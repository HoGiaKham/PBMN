import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Workflow } from "./entities/workflow.entity";
import { WorkflowController } from "./workflow.controller";
import { WorkflowService } from "./workflow.service";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";

@Module({
  imports: [HttpModule, TypeOrmModule.forFeature([Workflow]), ProducersModule],
  controllers: [WorkflowController],
  providers: [WorkflowService],
  exports: [WorkflowService],
})
export class WorkflowModule {}
