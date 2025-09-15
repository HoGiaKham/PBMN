import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { QueueConfigs } from "../configs/queue.config";
import { FacebookSyncProducer } from "./facebook-sync.producer";
import { WorkflowProducer } from "./workflow.producer";
import { FacebookProducer } from "./facebook.producer";

@Module({
  imports: [BullModule.registerQueue(...QueueConfigs)],
  providers: [FacebookSyncProducer, FacebookProducer, WorkflowProducer],
  exports: [FacebookSyncProducer, FacebookProducer, WorkflowProducer],
})
export class ProducersModule {}
