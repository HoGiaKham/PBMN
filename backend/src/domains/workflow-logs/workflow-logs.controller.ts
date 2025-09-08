// src/domains/workflow-logs/workflow-logs.controller.ts
import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  DefaultValuePipe,
  ParseIntPipe,
  NotFoundException,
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

  // GET /workflow-logs/batches
  @Get("batches")
  async listBatches(
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query() q: BatchFilterDto,
  ): Promise<PaginatedResult<WorkflowBatch>> {
    return this.service.listBatches(q, { page, limit });
  }

  // GET /workflow-logs/batches/:batchId
  @Get("batches/:batchId")
  async getBatch(
    @Param("batchId", ParseIntPipe) batchId: number,
  ): Promise<WorkflowBatch> {
    const batch = await this.service.getBatch(batchId);
    if (!batch) throw new NotFoundException("Batch not found");
    return batch;
  }

  // GET /workflow-logs/batches/:batchId/runs
  @Get("batches/:batchId/runs")
  async runsInBatch(
    @Param("batchId", ParseIntPipe) batchId: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<PaginatedResult<WorkflowRun>> {
    return this.service.runsInBatch(batchId, { page, limit });
  }

  // GET /workflow-logs/runs/:runId
  @Get("runs/:runId")
  async getRun(
    @Param("runId", ParseIntPipe) runId: number,
  ): Promise<WorkflowRun> {
    const run = await this.service.getRun(runId);
    if (!run) throw new NotFoundException("Run not found");
    return run;
  }

  // GET /workflow-logs/runs/:runId/accounts
  @Get("runs/:runId/accounts")
  async accountsInRun(
    @Param("runId", ParseIntPipe) runId: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ): Promise<PaginatedResult<WorkflowAccountRun>> {
    return this.service.accountsInRun(runId, { page, limit });
  }

  // GET /workflow-logs/accounts/:accountRunId
  @Get("accounts/:accountRunId")
  async getAccountRun(
    @Param("accountRunId", ParseIntPipe) accountRunId: number,
  ): Promise<WorkflowAccountRun> {
    const acc = await this.service.getAccountRun(accountRunId);
    if (!acc) throw new NotFoundException("Account run not found");
    return acc;
  }

  // GET /workflow-logs/accounts/:accountRunId/ad-events
  @Get("accounts/:accountRunId/ad-events")
  async adEvents(
    @Param("accountRunId", ParseIntPipe) accountRunId: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query() q: AdEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowAdEvent>> {
    return this.service.adEventsByAccountRun(accountRunId, q, { page, limit });
  }

  // GET /workflow-logs/accounts/:accountRunId/action-events
  @Get("accounts/:accountRunId/action-events")
  async actionEvents(
    @Param("accountRunId", ParseIntPipe) accountRunId: number,
    @Query("page", new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query("limit", new DefaultValuePipe(50), ParseIntPipe) limit: number,
    @Query() q: ActionEventsFilterDto,
  ): Promise<PaginatedResult<WorkflowActionEvent>> {
    return this.service.actionEventsByAccountRun(accountRunId, q, {
      page,
      limit,
    });
  }
}
