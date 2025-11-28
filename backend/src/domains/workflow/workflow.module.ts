import { HttpModule } from "@nestjs/axios";
import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WORKFLOW_QUEUE_CONFIG } from "src/interfaces/queue/configs/queue.config";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { Workflow } from "./entities/workflow.entity";
import { WorkflowController } from "./workflow.controller";
import { WorkflowService } from "./workflow.service";

@Module({
  imports: [
    HttpModule,
    TypeOrmModule.forFeature([Workflow]),
    ProducersModule,
    BullModule.registerQueue(WORKFLOW_QUEUE_CONFIG),
  ],
  controllers: [WorkflowController],
  providers: [WorkflowService],
  exports: [WorkflowService],
})
export class WorkflowModule {}
