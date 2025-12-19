// src/shared/workflow-logs/workflow-logs.module.ts
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WorkflowAccountRun } from "./domain/entities/workflow-account-run.entity";
import { WorkflowActionEvent } from "./domain/entities/workflow-action-event.entity";
import { WorkflowAdEvent } from "./domain/entities/workflow-ad-event.entity";
import { WorkflowBatch } from "./domain/entities/workflow-batch.entity";
import { WorkflowRun } from "./domain/entities/workflow-run.entity";
import { WorkflowLogsController } from "./interface/controllers/workflow-logs.controller";
import { ListBatchesUseCase } from "./application/use-cases/list-batches.usecase";
import { ListWorkflowRunsUseCase } from "./application/use-cases/list-workflow-runs.usecase";
import { ListWorkflowAccountRunsUseCase } from "./application/use-cases/list-workflow-account-runs.usecase";
import { ListAdEventsUseCase } from "./application/use-cases/list-ad-events.usecase";
import { ListActionEventsUseCase } from "./application/use-cases/list-action-events.usecase";
import { GetOrCreateBatchUseCase } from "./application/use-cases/get-or-create-batch.usecase";
import { TryFinalizeWorkflowRunUseCase } from "./application/use-cases/try-finalize-workflow-run.usecase";
import { StartWorkflowRunUseCase } from "./application/use-cases/start-workflow-run.usecase";
import { FinishWorkflowRunUseCase } from "./application/use-cases/finish-workflow-run.usecase";
import { StartWorkflowAccountRunUseCase } from "./application/use-cases/start-workflow-account-run.usecase";
import { FinishWorkflowAccountRunUseCase } from "./application/use-cases/finish-workflow-account-run.usecase";
import { LogAdsFetchedUseCase } from "./application/use-cases/log-ads-fetched.usecase";
import { LogAdValidatedUseCase } from "./application/use-cases/log-ad-validated.usecase";
import { LogAdsValidatedUseCase } from "./application/use-cases/log-ads-validated.usecase";
import { LogActionRunUseCase } from "./application/use-cases/log-action-run.usecase";
import { LogActionsRunUseCase } from "./application/use-cases/log-actions-run.usecase";
import { SummaryByAccountUseCase } from "./application/use-cases/summary-by-account.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      WorkflowBatch,
      WorkflowRun,
      WorkflowAccountRun,
      WorkflowAdEvent,
      WorkflowActionEvent,
    ]),
  ],
  controllers: [WorkflowLogsController],
  providers: [
    // Read use cases
    ListBatchesUseCase,
    ListWorkflowRunsUseCase,
    ListWorkflowAccountRunsUseCase,
    ListAdEventsUseCase,
    ListActionEventsUseCase,
    // Write use cases
    GetOrCreateBatchUseCase,
    TryFinalizeWorkflowRunUseCase,
    StartWorkflowRunUseCase,
    FinishWorkflowRunUseCase,
    StartWorkflowAccountRunUseCase,
    FinishWorkflowAccountRunUseCase,
    LogAdsFetchedUseCase,
    LogAdValidatedUseCase,
    LogAdsValidatedUseCase,
    LogActionRunUseCase,
    LogActionsRunUseCase,
    SummaryByAccountUseCase,
  ],
  exports: [
    // Read use cases
    ListBatchesUseCase,
    ListWorkflowRunsUseCase,
    ListWorkflowAccountRunsUseCase,
    ListAdEventsUseCase,
    ListActionEventsUseCase,
    // Write use cases
    GetOrCreateBatchUseCase,
    TryFinalizeWorkflowRunUseCase,
    StartWorkflowRunUseCase,
    FinishWorkflowRunUseCase,
    StartWorkflowAccountRunUseCase,
    FinishWorkflowAccountRunUseCase,
    LogAdsFetchedUseCase,
    LogAdValidatedUseCase,
    LogAdsValidatedUseCase,
    LogActionRunUseCase,
    LogActionsRunUseCase,
    SummaryByAccountUseCase,
  ],
})
export class WorkflowLogsModule {}
