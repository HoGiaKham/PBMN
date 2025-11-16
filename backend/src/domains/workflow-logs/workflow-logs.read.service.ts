import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { Repository } from "typeorm";
import { ActionEventsFilterDto } from "./dto/action-events-filter.dto";
import { AdEventsFilterDto } from "./dto/ad-events-filter.dto";
import { BatchFilterDto } from "./dto/batch-filter.dto";
import { WorkflowAccountRunsQueryDto } from "./dto/workflow-account-runs-query.dto";
import { WorkflowRunsQueryDto } from "./dto/workflow-runs-query.dto";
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
    q: BatchFilterDto,
  ): Promise<PaginatedResult<WorkflowBatch>> {
    const { page, limit, batchId, businessDate, batchKey } = q;
    const skip = (page - 1) * limit;

    const countQB = this.batchRepo.createQueryBuilder("b");
    if (batchId) countQB.andWhere("b.id = :bid", { bid: batchId });
    if (businessDate)
      countQB.andWhere("b.business_date = :bd", { bd: businessDate });
    if (batchKey) countQB.andWhere("b.batch_key = :bk", { bk: batchKey });
    const total = await countQB.getCount();

    const dataQB = this.batchRepo.createQueryBuilder("b");
    if (batchId) dataQB.andWhere("b.id = :bid", { bid: batchId });
    if (businessDate)
      dataQB.andWhere("b.business_date = :bd", { bd: businessDate });
    if (batchKey) dataQB.andWhere("b.batch_key = :bk", { bk: batchKey });

    const data = await dataQB
      .orderBy("b.window_start", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }

  // ===== Runs (query-only) =====
  async listRuns(
    q: WorkflowRunsQueryDto,
  ): Promise<PaginatedResult<WorkflowRun>> {
    const { page, limit, runId, batchId } = q;
    const skip = (page - 1) * limit;

    const base = this.runRepo.createQueryBuilder("r");
    if (runId) base.andWhere("r.id = :rid", { rid: runId });
    if (batchId) base.andWhere("r.batch_id = :bid", { bid: batchId });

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
    q: WorkflowAccountRunsQueryDto,
  ): Promise<PaginatedResult<WorkflowAccountRun>> {
    const { page, limit, accountRunId, runId } = q;
    const skip = (page - 1) * limit;

    const base = this.accRepo.createQueryBuilder("a");
    if (accountRunId) base.andWhere("a.id = :aid", { aid: accountRunId });
    if (runId) base.andWhere("a.workflow_run_id = :rid", { rid: runId });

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
    q: AdEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowAdEvent>> {
    const { page, limit, accountRunId, eventType, result, adId } = q;
    const skip = (page - 1) * limit;

    const base = this.adRepo.createQueryBuilder("e");
    if (accountRunId)
      base.andWhere("e.workflow_account_run_id = :ar", { ar: accountRunId });
    if (eventType) base.andWhere("e.event_type = :t", { t: eventType });
    if (result) base.andWhere("e.result = :r", { r: result });
    if (adId) base.andWhere("e.ad_id = :ad", { ad: adId });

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
    q: ActionEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowActionEvent>> {
    const { page, limit, accountRunId, action, result, adId } = q;
    const skip = (page - 1) * limit;

    const base = this.actionRepo.createQueryBuilder("e");
    if (accountRunId)
      base.andWhere("e.workflow_account_run_id = :ar", { ar: accountRunId });
    if (action) base.andWhere("e.action = :a", { a: action });
    if (result) base.andWhere("e.result = :r", { r: result });
    if (adId) base.andWhere("e.ad_id = :ad", { ad: adId });

    const total = await base.getCount();
    const data = await base
      .orderBy("e.action_at", "DESC")
      .skip(skip)
      .take(limit)
      .getMany();

    return new PaginatedResult(data, total, page, limit);
  }
}
