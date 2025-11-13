import { Controller, Get, Query, UseGuards } from "@nestjs/common";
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
import { WorkflowRunsQueryDto } from "./dto/workflow-runs-query.dto";
import { WorkflowAccountRunsQueryDto } from "./dto/workflow-account-runs-query.dto";

@UseGuards(JwtAuthGuard)
@Controller("workflow-logs")
export class WorkflowLogsController {
  constructor(private readonly service: WorkflowLogsReadService) {}

  // ===== Batches =====
  // GET /workflow-logs/batches?batchId?&businessDate?&batchKey?&page=&limit=
  @Get("batches")
  async listBatches(
    @Query() query: BatchFilterDto,
  ): Promise<PaginatedResult<WorkflowBatch>> {
    return this.service.listBatches(query);
  }

  // ===== Runs =====
  // GET /workflow-logs/runs?runId?&batchId?&page=&limit=
  @Get("runs")
  async listRuns(
    @Query() query: WorkflowRunsQueryDto,
  ): Promise<PaginatedResult<WorkflowRun>> {
    return this.service.listRuns(query);
  }

  // ===== Account runs =====
  // GET /workflow-logs/accounts?accountRunId?&runId?&page=&limit=
  @Get("accounts")
  async listAccounts(
    @Query() query: WorkflowAccountRunsQueryDto,
  ): Promise<PaginatedResult<WorkflowAccountRun>> {
    return this.service.listAccounts(query);
  }

  // ===== Ad events =====
  // GET /workflow-logs/ad-events?accountRunId?&eventType?&result?&adId?&page=&limit=
  @Get("ad-events")
  async adEvents(
    @Query() query: AdEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowAdEvent>> {
    return this.service.listAdEvents(query);
  }

  // ===== Action events =====
  // GET /workflow-logs/action-events?accountRunId?&action?&result?&adId?&page=&limit=
  @Get("action-events")
  async actionEvents(
    @Query() query: ActionEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowActionEvent>> {
    return this.service.listActionEvents(query);
  }
}
