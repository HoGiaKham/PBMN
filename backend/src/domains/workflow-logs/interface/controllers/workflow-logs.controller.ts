import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { WorkflowBatch } from "../../domain/entities/workflow-batch.entity";
import { WorkflowRun } from "../../domain/entities/workflow-run.entity";
import { WorkflowAccountRun } from "../../domain/entities/workflow-account-run.entity";
import { WorkflowAdEvent } from "../../domain/entities/workflow-ad-event.entity";
import { WorkflowActionEvent } from "../../domain/entities/workflow-action-event.entity";
import { BatchFilterDto } from "../../application/dto/batch-filter.dto";
import { AdEventsFilterDto } from "../../application/dto/ad-events-filter.dto";
import { ActionEventsFilterDto } from "../../application/dto/action-events-filter.dto";
import { WorkflowRunsQueryDto } from "../../application/dto/workflow-runs-query.dto";
import { WorkflowAccountRunsQueryDto } from "../../application/dto/workflow-account-runs-query.dto";
import { ListBatchesUseCase } from "../../application/use-cases/list-batches.usecase";
import { ListWorkflowRunsUseCase } from "../../application/use-cases/list-workflow-runs.usecase";
import { ListWorkflowAccountRunsUseCase } from "../../application/use-cases/list-workflow-account-runs.usecase";
import { ListAdEventsUseCase } from "../../application/use-cases/list-ad-events.usecase";
import { ListActionEventsUseCase } from "../../application/use-cases/list-action-events.usecase";

@UseGuards(JwtAuthGuard)
@Controller("workflow-logs")
export class WorkflowLogsController {
  constructor(
    private readonly listBatchesUseCase: ListBatchesUseCase,
    private readonly listWorkflowRunsUseCase: ListWorkflowRunsUseCase,
    private readonly listWorkflowAccountRunsUseCase: ListWorkflowAccountRunsUseCase,
    private readonly listAdEventsUseCase: ListAdEventsUseCase,
    private readonly listActionEventsUseCase: ListActionEventsUseCase,
  ) {}

  // ===== Batches =====
  // GET /workflow-logs/batches?batchId?&businessDate?&batchKey?&page=&limit=
  @Get("batches")
  async listBatches(
    @Query() query: BatchFilterDto,
  ): Promise<PaginatedResult<WorkflowBatch>> {
    return this.listBatchesUseCase.execute(query);
  }

  // ===== Runs =====
  // GET /workflow-logs/runs?runId?&batchId?&page=&limit=
  @Get("runs")
  async listRuns(
    @Query() query: WorkflowRunsQueryDto,
  ): Promise<PaginatedResult<WorkflowRun>> {
    return this.listWorkflowRunsUseCase.execute(query);
  }

  // ===== Account runs =====
  // GET /workflow-logs/accounts?accountRunId?&runId?&page=&limit=
  @Get("accounts")
  async listAccounts(
    @Query() query: WorkflowAccountRunsQueryDto,
  ): Promise<PaginatedResult<WorkflowAccountRun>> {
    return this.listWorkflowAccountRunsUseCase.execute(query);
  }

  // ===== Ad events =====
  // GET /workflow-logs/ad-events?accountRunId?&eventType?&result?&adId?&page=&limit=
  @Get("ad-events")
  async adEvents(
    @Query() query: AdEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowAdEvent>> {
    return this.listAdEventsUseCase.execute(query);
  }

  // ===== Action events =====
  // GET /workflow-logs/action-events?accountRunId?&action?&result?&adId?&page=&limit=
  @Get("action-events")
  async actionEvents(
    @Query() query: ActionEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowActionEvent>> {
    return this.listActionEventsUseCase.execute(query);
  }
}
