// src/shared/workflow-logs/workflow-logs.module.ts
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WorkflowAccountRun } from "./entities/workflow-account-run.entity";
import { WorkflowActionEvent } from "./entities/workflow-action-event.entity";
import { WorkflowAdEvent } from "./entities/workflow-ad-event.entity";
import { WorkflowBatch } from "./entities/workflow-batch.entity";
import { WorkflowRun } from "./entities/workflow-run.entity";
import { WorkflowLogsController } from "./workflow-logs.controller";
import { WorkflowLogsReadService } from "./workflow-logs.read.service";
import { WorkflowLogsService } from "./workflow-logs.service";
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
  providers: [WorkflowLogsReadService, WorkflowLogsService],
  exports: [WorkflowLogsService, WorkflowLogsReadService],
})
export class WorkflowLogsModule {}
