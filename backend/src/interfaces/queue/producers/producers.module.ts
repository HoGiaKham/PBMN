import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { QueueConfigs } from "../configs/queue.config";
import { FacebookSyncProducer } from "./facebook-sync.producer";
import { WorkflowProducer } from "./workflow.producer";
import { FacebookProducer } from "./facebook.producer";
import { FlowProducer } from "bullmq";
import { PREFIX_QUEUE } from "src/shared/value-objects/queue.constants";

@Module({
  imports: [BullModule.registerQueue(...QueueConfigs)],
  providers: [
    {
      provide: FlowProducer,
      useFactory: () => {
        return new FlowProducer({
          connection: {
            url: process.env.REDIS_URL,
          },
          prefix: PREFIX_QUEUE,
        });
      },
    },
    FacebookSyncProducer,
    FacebookProducer,
    WorkflowProducer,
  ],
  exports: [FacebookSyncProducer, FacebookProducer, WorkflowProducer],
})
export class ProducersModule {}
