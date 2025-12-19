import { HttpModule } from "@nestjs/axios";
import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WORKFLOW_QUEUE_CONFIG } from "src/interfaces/queue/configs/queue.config";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { Workflow } from "./domain/entities/workflow.entity";
import { WorkflowController } from "./interface/controllers/workflow.controller";
import { ListSchedulersUseCase } from "./application/use-cases/list-schedulers.usecase";
import { RemoveSchedulerUseCase } from "./application/use-cases/remove-scheduler.usecase";
import { ListWorkflowsUseCase } from "./application/use-cases/list-workflows.usecase";
import { FindWorkflowByIdUseCase } from "./application/use-cases/find-workflow-by-id.usecase";
import { CreateOrUpdateWorkflowUseCase } from "./application/use-cases/create-or-update-workflow.usecase";
import { DeleteWorkflowUseCase } from "./application/use-cases/delete-workflow.usecase";
import { RunWorkflowUseCase } from "./application/use-cases/run-workflow.usecase";
import { FindWorkflowsByRunningUseCase } from "./application/use-cases/find-workflows-by-running.usecase";

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([Workflow]),
    ProducersModule,
    BullModule.registerQueue(WORKFLOW_QUEUE_CONFIG),
  ],
  controllers: [WorkflowController],
  providers: [
    ListSchedulersUseCase,
    RemoveSchedulerUseCase,
    ListWorkflowsUseCase,
    FindWorkflowByIdUseCase,
    CreateOrUpdateWorkflowUseCase,
    DeleteWorkflowUseCase,
    RunWorkflowUseCase,
    FindWorkflowsByRunningUseCase,
  ],
  exports: [
    ListSchedulersUseCase,
    RemoveSchedulerUseCase,
    ListWorkflowsUseCase,
    FindWorkflowByIdUseCase,
    CreateOrUpdateWorkflowUseCase,
    DeleteWorkflowUseCase,
    RunWorkflowUseCase,
    FindWorkflowsByRunningUseCase,
  ],
})
export class WorkflowModule {}
