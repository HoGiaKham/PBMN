import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UploadService } from "src/domains/upload/upload.service";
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
    private readonly uploadService: UploadService,
  ) { }

  /**
   * Tạo batch (pending) -> finalize/validate tất cả items song song (allSettled)
   * -> tạo jobs cho items thành công -> update batch = running -> trả kết quả.
   * Chưa enqueue (bạn sẽ tự thêm sau).
   */
  async createBatch(userId: number, dto: CreateBatchDto) {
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

    // 2) Validate / finalize từng media item
    // const settled =
    await Promise.allSettled(
      dto.items.map(async (item) => {
        await this.facebookProducer.enqueueAdCreator({
          ...item,
          batchId: batch.id,
          accountId: dto.accountId,
          providerAccountId: dto.providerAccountId,
          adChannelId: dto.adChannelId,
          providerAdChannelId: dto.providerAdChannelId,
          userId,
          templateCampaign: dto.templateCampaign,
          pageWelcomeMessage: dto.pageWelcomeMessage,
        });

        return { ...item };
        // if (item.media.sessionId) {
        //   if (!item.media.size || item.media.size <= 0) {
        //     throw new BadRequestException(`Item[${idx}] invalid size`);
        //   }
        //   const fin = await this.uploadService.finalizeUpload(
        //     item.media.sessionId,
        //     item.media.size,
        //   );

        //   return { uploadFileId: fin.id, ...it };
        // }

        // throw new BadRequestException(`Item[${idx}] missing file info`);
      }),
    );

    // const successes: any[] = [];
    // const failures: any[] = [];

    // settled.forEach((r, i) => {
    //   if (r.status === "fulfilled") {
    //     this.facebookProducer.enqueueAdCreator({
    //       media: {
    //         url: r.value.url,
    //         sessionId: r.value.sessionId,
    //         size: r.value.size,
    //       },
    //     });
    //     successes.push(r.value);
    //   } else
    //     failures.push({
    //       index: i,
    //       error: r.reason?.message ?? String(r.reason),
    //     });
    // });

    // 4) Tạo jobs cho item thành công
    // const jobs =
    //   successes.length > 0
    //     ? await this.jobRepo.save(
    //         successes.map((s) =>
    //           this.jobRepo.create({
    //             batchId: batch.id,
    //             uploadFileId: s.uploadFileId,
    //             payload: {},
    //             status: "pending",
    //             attempts: 0,
    //             maxAttempts: 5,
    //           }),
    //         ),
    //       )
    //     : [];

    const jobs = [];

    // 5) Update batch = running
    await this.batchRepo.update(batch.id, { status: "running" });

    // 6) Trả kết quả
    return {
      batchId: batch.id,
      totalRequested: dto.items.length,
      totalAccepted: jobs.length,
      // totalRejected: failures.length,
    };
  }

  async getBatch(userId: number, batchId: number) {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) throw new NotFoundException("Batch not found");
    if (batch.userId !== userId) throw new ForbiddenException();
    const jobs = await this.jobRepo.find({
      where: { batchId },
      order: { id: "ASC" },
    });
    return { ...batch, jobs };
  }

  async getJobLogs(userId: number, jobId: number) {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException("Job not found");
    const batch = await this.batchRepo.findOne({ where: { id: job.batchId } });
    if (!batch || batch.userId !== userId) throw new ForbiddenException();

    const logs = await this.logRepo.find({
      where: { jobId },
      order: { id: "ASC" },
    });
    return logs;
  }

  /** Retry thủ công một job (chưa enqueue – bạn gắn sau) */
  async retryJob(userId: number, jobId: number) {
    const job = await this.jobRepo.findOne({ where: { id: jobId } });
    if (!job) throw new NotFoundException("Job not found");
    const batch = await this.batchRepo.findOne({ where: { id: job.batchId } });
    if (!batch || batch.userId !== userId) throw new ForbiddenException();

    await this.jobRepo.update(
      { id: jobId },
      { status: "pending", errorMessage: null, attempts: 0 },
    );

    // TODO: enqueue lại job này (BullMQ)
    // await this.enqueueSingleJob(jobId)

    return { ok: true };
  }

  async createOrUpdateJob(
    jobId?: number,
    opts?: {
      batchId: number;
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
   * Append nhiều logs cho job
   */
  async appendJobsLogs(jobId: number, logs: JobLogInput[]) {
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
