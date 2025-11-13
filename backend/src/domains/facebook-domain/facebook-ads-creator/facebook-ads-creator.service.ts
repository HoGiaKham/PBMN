import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { Repository } from "typeorm";
import { FacebookProducer } from "./../../../interfaces/queue/producers/facebook.producer";
import { CreateBatchDto } from "./dto/create-batch.dto";
import { AdBatch } from "./entities/ad-batch.entity";
import { AdJobLog } from "./entities/ad-job-log.entity";
import { AdJob } from "./entities/ad-job.entity";
import { JobLogInput, JobStatus } from "./types/job-log.types";

@Injectable()
export class FacebookAdsCreatorService {
  constructor(
    @InjectRepository(AdBatch) private readonly batchRepo: Repository<AdBatch>,
    @InjectRepository(AdJob) private readonly jobRepo: Repository<AdJob>,
    @InjectRepository(AdJobLog) private readonly logRepo: Repository<AdJobLog>,
    private readonly facebookProducer: FacebookProducer,
  ) {}

  /**
   * Tạo batch mới với trạng thái "pending".
   * - Lưu batch vào DB.
   * - Gửi các item vào queue (enqueueAdCreator).
   * - (Chưa tạo jobs thực tế, phần enqueue sẽ bổ sung sau).
   * - Cập nhật batch sang trạng thái "running".
   * - Trả về batchId và thống kê số lượng item.
   */
  async createBatch(userId: string, dto: CreateBatchDto) {
    if (!dto.items?.length) {
      throw new BadRequestException("No items");
    }

    // 1) Tạo batch trạng thái pending
    const batch = await this.batchRepo.save(
      this.batchRepo.create({
        userId,
        total: dto.items.length,
        status: "pending",
      }),
    );

    const jobs = await Promise.all(
      dto.items.map((item) =>
        this.createOrUpdateJob(undefined, {
          batchId: batch.id,
          status: "pending",
          payload: item, // lưu payload gốc nếu muốn
        }),
      ),
    );

    // 3) Enqueue flow cha + con (payload có kèm jobId)
    await this.facebookProducer.enqueueAdCreator(
      batch.id,
      userId,
      jobs.map((job, idx) => ({
        ...dto.items[idx],
        userId,
        jobId: job.id,
        batchId: batch.id,
        accountId: dto.accountId,
        providerAccountId: dto.providerAccountId,
        adChannelId: dto.adChannelId,
        providerAdChannelId: dto.providerAdChannelId,
        globalConfig: dto.globalConfig,
      })),
    );

    // 4) Update batch = running
    await this.batchRepo.update(batch.id, { status: "running" });

    // 5) Trả kết quả
    return {
      batchId: batch.id,
      totalRequested: dto.items.length,
      totalAccepted: jobs.length,
    };
  }

  /**
   * Cập nhật batch với dữ liệu truyền sẵn (status, done, failed...)
   */
  async updateBatch(
    batchId: string,
    payload: Partial<Pick<AdBatch, "status" | "done" | "failed" | "total">>,
  ) {
    await this.batchRepo.update({ id: batchId }, payload);
    return this.batchRepo.findOne({ where: { id: batchId } });
  }

  /**
   * Lấy danh sách batches có phân trang theo user.
   */
  async getBatches(
    userId: string,
    query: PaginatedQuery,
  ): Promise<PaginatedResult<AdBatch>> {
    const { page, limit } = query;
    const [data, total] = await this.batchRepo.findAndCount({
      where: { userId },
      order: { id: "DESC" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return { data, page, limit, total };
  }

  /**
   * Lấy chi tiết 1 batch kèm danh sách jobs.
   * - Kiểm tra batch tồn tại và thuộc về user.
   */
  async getBatch(userId: string, batchId: string) {
    const batch = await this.batchRepo.findOne({
      where: { id: batchId },
      relations: ["jobs", "jobs.logs"], // load đủ 3 cấp
    });

    if (!batch) throw new NotFoundException("Batch not found");
    if (batch.userId !== userId) throw new ForbiddenException();

    // Sort jobs và logs ASC
    const compareIds = (a: string, b: string) => {
      const diff = BigInt(a) - BigInt(b);
      if (diff > 0n) return 1;
      if (diff < 0n) return -1;
      return 0;
    };

    batch.jobs = (batch.jobs ?? []).sort((a, b) => compareIds(a.id, b.id));
    batch.jobs.forEach((job) => {
      job.logs = (job.logs ?? []).sort((a, b) => compareIds(a.id, b.id));
    });

    return batch;
  }

  /**
   * Retry thủ công một job.
   * - Reset status về "pending".
   * - Reset attempts = 0 và xoá errorMessage.
   * - TODO: enqueue lại job (sau).
   */
  async retryJob(userId: string, jobId: string) {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException("Job not found");

    const batch = await this.batchRepo.findOne({ where: { id: job.batchId } });
    if (!batch || batch.userId !== userId) throw new ForbiddenException();

    await this.jobRepo.update(
      { id: jobId },
      { status: "pending", errorMessage: null, attempts: 0 },
    );

    // TODO: enqueue lại job này (BullMQ)
    return { ok: true };
  }

  /**
   * Tạo mới hoặc cập nhật job.
   * - Nếu có jobId: update job.
   * - Nếu không có jobId: tạo job mới trong batch.
   */
  async createOrUpdateJob(
    jobId?: string,
    opts?: {
      batchId: string;
      status?: JobStatus;
      payload?: Record<string, any>;
      maxAttempts?: number;
      errorMessage?: string;
    },
  ): Promise<AdJob> {
    if (jobId) {
      // Update job
      const job = await this.jobRepo.findOne({ where: { id: jobId } });
      if (!job) {
        throw new NotFoundException(`Job ${jobId} not found`);
      }

      job.payload = opts?.payload ?? job.payload;
      job.status = opts?.status ?? job.status;
      job.errorMessage = opts?.errorMessage ?? job.errorMessage;
      job.maxAttempts = opts?.maxAttempts ?? job.maxAttempts;
      job.attempts = 0;
      return this.jobRepo.save(job);
    }

    if (!opts) {
      throw new BadRequestException("Missing options to create job");
    }

    // Create job mới
    const job = this.jobRepo.create({
      batchId: opts.batchId,
      payload: opts.payload,
      status: opts.status ?? "pending",
      attempts: 0,
      maxAttempts: opts.maxAttempts ?? 5,
    });

    return this.jobRepo.save(job);
  }

  /**
   * Ghi thêm nhiều logs cho một job.
   */
  async appendJobsLogs(jobId: string, logs: JobLogInput[]) {
    const entities = logs.map((l) =>
      this.logRepo.create({
        jobId,
        step: l.step,
        status: l.status,
        message: l.message,
        meta: l.meta,
      }),
    );
    return this.logRepo.save(entities);
  }
}
