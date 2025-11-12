import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { Repository } from "typeorm";
import { ActionEventsFilterDto } from "./dto/action-events-filter.dto";
import { AdEventsFilterDto } from "./dto/ad-events-filter.dto";
import { BatchFilterDto } from "./dto/batch-filter.dto";
import { WorkflowAccountRun } from "./entities/workflow-account-run.entity";
import { WorkflowActionEvent } from "./entities/workflow-action-event.entity";
import { WorkflowAdEvent } from "./entities/workflow-ad-event.entity";
import { WorkflowBatch } from "./entities/workflow-batch.entity";
import { WorkflowRun } from "./entities/workflow-run.entity";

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

  // ===== Batches (query-only) =====
  async listBatches(
    q: BatchFilterDto & { batchId?: number },
    pageQ: PaginatedQuery,
  ): Promise<PaginatedResult<WorkflowBatch>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const countQB = this.batchRepo.createQueryBuilder("b");
    if (q.batchId) countQB.andWhere("b.id = :bid", { bid: q.batchId });
    if (q.businessDate)
      countQB.andWhere("b.business_date = :bd", { bd: q.businessDate });
    if (q.batchKey) countQB.andWhere("b.batch_key = :bk", { bk: q.batchKey });
    const total = await countQB.getCount();

    const dataQB = this.batchRepo.createQueryBuilder("b");
    if (q.batchId) dataQB.andWhere("b.id = :bid", { bid: q.batchId });
    if (q.businessDate)
      dataQB.andWhere("b.business_date = :bd", { bd: q.businessDate });
    if (q.batchKey) dataQB.andWhere("b.batch_key = :bk", { bk: q.batchKey });

    const data = await dataQB
      .orderBy("b.window_start", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  // ===== Runs (query-only) =====
  async listRuns(
    q: { runId?: number; batchId?: number },
    pageQ: PaginatedQuery,
  ): Promise<PaginatedResult<WorkflowRun>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const base = this.runRepo.createQueryBuilder("r");
    if (q.runId) base.andWhere("r.id = :rid", { rid: q.runId });
    if (q.batchId) base.andWhere("r.batch_id = :bid", { bid: q.batchId });

    const total = await base.getCount();
    const data = await base
      .orderBy("r.started_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  // ===== Account runs (query-only) =====
  async listAccounts(
    q: { accountRunId?: number; runId?: number },
    pageQ: PaginatedQuery,
  ): Promise<PaginatedResult<WorkflowAccountRun>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const base = this.accRepo.createQueryBuilder("a");
    if (q.accountRunId) base.andWhere("a.id = :aid", { aid: q.accountRunId });
    if (q.runId) base.andWhere("a.workflow_run_id = :rid", { rid: q.runId });

    const total = await base.getCount();
    const data = await base
      .orderBy("a.started_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  // ===== Ad events (query-only) =====
  async listAdEvents(
    q: AdEventsFilterDto & { accountRunId?: number },
    pageQ: PaginatedQuery,
  ): Promise<PaginatedResult<WorkflowAdEvent>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const base = this.adRepo.createQueryBuilder("e");
    if (q.accountRunId)
      base.andWhere("e.workflow_account_run_id = :ar", { ar: q.accountRunId });
    if ((q as any).eventType)
      base.andWhere("e.event_type = :t", { t: (q as any).eventType });
    if ((q as any).result)
      base.andWhere("e.result = :r", { r: (q as any).result });
    if ((q as any).adId)
      base.andWhere("e.ad_id = :ad", { ad: (q as any).adId });

    const total = await base.getCount();
    const data = await base
      .orderBy("e.event_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  // ===== Action events (query-only) =====
  async listActionEvents(
    q: ActionEventsFilterDto & { accountRunId?: number },
    pageQ: PaginatedQuery,
  ): Promise<PaginatedResult<WorkflowActionEvent>> {
    const { page, limit } = pageQ;
    const skip = (page - 1) * limit;

    const base = this.actionRepo.createQueryBuilder("e");
    if (q.accountRunId)
      base.andWhere("e.workflow_account_run_id = :ar", { ar: q.accountRunId });
    if ((q as any).action)
      base.andWhere("e.action = :a", { a: (q as any).action });
    if ((q as any).result)
      base.andWhere("e.result = :r", { r: (q as any).result });
    if ((q as any).adId)
      base.andWhere("e.ad_id = :ad", { ad: (q as any).adId });

    const total = await base.getCount();
    const data = await base
      .orderBy("e.action_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }
}
