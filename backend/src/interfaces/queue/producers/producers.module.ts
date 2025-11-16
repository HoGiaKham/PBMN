import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { QueueConfigs } from "../configs/queue.config";
import { FacebookSyncProducer } from "./facebook-sync.producer";
import { WorkflowProducer } from "./workflow.producer";
import { FacebookProducer } from "./facebook.producer";
import { FlowProducer } from "bullmq";
import { PREFIX_QUEUE } from "src/shared/value-objects/queue.constants";
import { ReportProducer } from "./report.producer";
import { TelesaleProducer } from "./telesale.producer";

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
    ReportProducer,
    TelesaleProducer,
  ],
  exports: [
    FacebookSyncProducer,
    FacebookProducer,
    WorkflowProducer,
    ReportProducer,
    TelesaleProducer,
  ],
})
export class ProducersModule {}
