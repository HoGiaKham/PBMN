import {
  Controller,
  Get,
  Query,
  UseGuards,
  DefaultValuePipe,
  ParseIntPipe,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { WorkflowLogsReadService } from "./workflow-logs.read.service";
import { WorkflowBatch } from "./entities/workflow-batch.entity";
import { WorkflowRun } from "./entities/workflow-run.entity";
import { WorkflowAccountRun } from "./entities/workflow-account-run.entity";
import { WorkflowAdEvent } from "./entities/workflow-ad-event.entity";
import { WorkflowActionEvent } from "./entities/workflow-action-event.entity";
import { BatchFilterDto } from "./dto/batch-filter.dto";
import { AdEventsFilterDto } from "./dto/ad-events-filter.dto";
import { ActionEventsFilterDto } from "./dto/action-events-filter.dto";

@UseGuards(JwtAuthGuard)
@Controller("workflow-logs")
export class WorkflowLogsController {
  constructor(private readonly service: WorkflowLogsReadService) {}

  // ===== Batches =====
  // GET /workflow-logs/batches?batchId?&businessDate?&batchKey?&page=&limit=
  @Get("batches")
  async listBatches(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query("batchId") batchId?: string,
    @Query() q?: BatchFilterDto,
  ): Promise<PaginatedResult<WorkflowBatch>> {
    const id = batchId ? Number(batchId) : undefined;
    return this.service.listBatches(
      { ...(q || {}), batchId: Number.isFinite(id) ? id : undefined },
      { page, limit },
    );
  }

  // ===== Runs =====
  // GET /workflow-logs/runs?runId?&batchId?&page=&limit=
  @Get("runs")
  async listRuns(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query("runId") runId?: string,
    @Query("batchId") batchId?: string,
  ): Promise<PaginatedResult<WorkflowRun>> {
    const r = runId ? Number(runId) : undefined;
    const b = batchId ? Number(batchId) : undefined;
    return this.service.listRuns(
      {
        runId: Number.isFinite(r) ? r : undefined,
        batchId: Number.isFinite(b) ? b : undefined,
      },
      { page, limit },
    );
  }

  // ===== Account runs =====
  // GET /workflow-logs/accounts?accountRunId?&runId?&page=&limit=
  @Get("accounts")
  async listAccounts(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query("accountRunId") accountRunId?: string,
    @Query("runId") runId?: string,
  ): Promise<PaginatedResult<WorkflowAccountRun>> {
    const a = accountRunId ? Number(accountRunId) : undefined;
    const r = runId ? Number(runId) : undefined;
    return this.service.listAccounts(
      {
        accountRunId: Number.isFinite(a) ? a : undefined,
        runId: Number.isFinite(r) ? r : undefined,
      },
      { page, limit },
    );
  }

  // ===== Ad events =====
  // GET /workflow-logs/ad-events?accountRunId?&eventType?&result?&adId?&page=&limit=
  @Get("ad-events")
  async adEvents(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query("accountRunId") accountRunId?: string,
    @Query() q?: AdEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowAdEvent>> {
    const ar = accountRunId ? Number(accountRunId) : undefined;
    return this.service.listAdEvents(
      { ...(q || {}), accountRunId: Number.isFinite(ar) ? ar : undefined },
      { page, limit },
    );
  }

  // ===== Action events =====
  // GET /workflow-logs/action-events?accountRunId?&action?&result?&adId?&page=&limit=
  @Get("action-events")
  async actionEvents(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query("accountRunId") accountRunId?: string,
    @Query() q?: ActionEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowActionEvent>> {
    const ar = accountRunId ? Number(accountRunId) : undefined;
    return this.service.listActionEvents(
      { ...(q || {}), accountRunId: Number.isFinite(ar) ? ar : undefined },
      { page, limit },
    );
  }
}
