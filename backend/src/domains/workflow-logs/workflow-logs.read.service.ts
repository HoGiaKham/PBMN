// src/domains/workflow-logs/workflow-logs.read.service.ts
import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { PageQueryDto } from "src/shared/dtos/page-query.dto";
import { WorkflowBatch } from "./entities/workflow-batch.entity";
import { WorkflowRun } from "./entities/workflow-run.entity";
import { WorkflowAccountRun } from "./entities/workflow-account-run.entity";
import { WorkflowAdEvent } from "./entities/workflow-ad-event.entity";
import { WorkflowActionEvent } from "./entities/workflow-action-event.entity";
import { BatchFilterDto } from "./dto/batch-filter.dto";
import { AdEventsFilterDto } from "./dto/ad-events-filter.dto";
import { ActionEventsFilterDto } from "./dto/action-events-filter.dto";

@Injectable()
export class WorkflowLogsReadService {
  constructor(
    @InjectRepository(WorkflowBatch)
    private readonly batchRepo: Repository<WorkflowBatch>,
    @InjectRepository(WorkflowRun)
    private readonly runRepo: Repository<WorkflowRun>,
    @InjectRepository(WorkflowAccountRun)
    private readonly accRepo: Repository<WorkflowAccountRun>,
    @InjectRepository(WorkflowAdEvent)
    private readonly adRepo: Repository<WorkflowAdEvent>,
    @InjectRepository(WorkflowActionEvent)
    private readonly actionRepo: Repository<WorkflowActionEvent>,
  ) {}

  // ===== Batches =====
  async listBatches(
    q: BatchFilterDto,
    pageQ: PageQueryDto,
  ): Promise<PaginatedResult<WorkflowBatch>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    // Count
    const countQB = this.batchRepo.createQueryBuilder("b");
    if (q.businessDate)
      countQB.andWhere("b.businessDate = :bd", { bd: q.businessDate });
    if (q.batchKey) countQB.andWhere("b.batchKey = :bk", { bk: q.batchKey });
    const total = await countQB.getCount();

    // Data
    const dataQB = this.batchRepo.createQueryBuilder("b");
    if (q.businessDate)
      dataQB.andWhere("b.businessDate = :bd", { bd: q.businessDate });
    if (q.batchKey) dataQB.andWhere("b.batchKey = :bk", { bk: q.batchKey });
    const data = await dataQB
      .orderBy("b.windowStart", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  async getBatch(batchId: number): Promise<WorkflowBatch> {
    const batch = await this.batchRepo.findOne({ where: { id: batchId } });
    if (!batch) throw new NotFoundException("Batch not found");
    return batch;
  }

  // ===== Runs =====
  async runsInBatch(
    batchId: number,
    pageQ: PageQueryDto,
  ): Promise<PaginatedResult<WorkflowRun>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const countQB = this.runRepo
      .createQueryBuilder("r")
      .where("r.batchId = :bid", { bid: batchId });
    const total = await countQB.getCount();

    const data = await this.runRepo
      .createQueryBuilder("r")
      .where("r.batchId = :bid", { bid: batchId })
      .orderBy("r.startedAt", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  async getRun(runId: number): Promise<WorkflowRun> {
    const run = await this.runRepo.findOne({ where: { id: runId } });
    if (!run) throw new NotFoundException("Run not found");
    return run;
  }

  // ===== Account runs =====
  async accountsInRun(
    runId: number,
    pageQ: PageQueryDto,
  ): Promise<PaginatedResult<WorkflowAccountRun>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const total = await this.accRepo
      .createQueryBuilder("a")
      .where("a.workflowRunId = :rid", { rid: runId })
      .getCount();

    const data = await this.accRepo
      .createQueryBuilder("a")
      .where("a.workflowRunId = :rid", { rid: runId })
      .orderBy("a.startedAt", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  async getAccountRun(accountRunId: number): Promise<WorkflowAccountRun> {
    const acc = await this.accRepo.findOne({ where: { id: accountRunId } });
    if (!acc) throw new NotFoundException("Account run not found");
    return acc;
  }

  // ===== Ad events =====
  async adEventsByAccountRun(
    accountRunId: number,
    q: AdEventsFilterDto,
    pageQ: PageQueryDto,
  ): Promise<PaginatedResult<WorkflowAdEvent>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const base = this.adRepo
      .createQueryBuilder("e")
      .where("e.workflowAccountRunId = :ar", { ar: accountRunId });
    if (q.eventType) base.andWhere("e.eventType = :t", { t: q.eventType });
    if (q.result) base.andWhere("e.result = :r", { r: q.result });
    if (q.adId) base.andWhere("e.adId = :ad", { ad: q.adId });

    const total = await base.getCount();
    const data = await base
      .orderBy("e.eventAt", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  // ===== Action events =====
  async actionEventsByAccountRun(
    accountRunId: number,
    q: ActionEventsFilterDto,
    pageQ: PageQueryDto,
  ): Promise<PaginatedResult<WorkflowActionEvent>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const base = this.actionRepo
      .createQueryBuilder("e")
      .where("e.workflowAccountRunId = :ar", { ar: accountRunId });
    if (q.action) base.andWhere("e.action = :a", { a: q.action });
    if (q.result) base.andWhere("e.result = :r", { r: q.result });
    if (q.adId) base.andWhere("e.adId = :ad", { ad: q.adId });

    const total = await base.getCount();
    const data = await base
      .orderBy("e.actionAt", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }
}
