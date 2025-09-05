import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { QueueConfigs } from "../configs/queue.config";
import { FacebookSyncProducer } from "./facebook-sync.producer";
import { WorkflowProducer } from "./workflow.producer";

@Module({
  imports: [BullModule.registerQueue(...QueueConfigs)],
  providers: [FacebookSyncProducer, WorkflowProducer],
  exports: [FacebookSyncProducer, WorkflowProducer],
})
export class ProducersModule {}
