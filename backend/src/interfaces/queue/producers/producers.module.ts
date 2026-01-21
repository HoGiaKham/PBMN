import { BullModule, getQueueToken } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { FlowProducer, Queue } from "bullmq";
import { PREFIX_QUEUE, QUEUES } from "src/shared/value-objects/queue.constants";
import { QueueConfigs } from "../configs/queue.config";
import { FacebookSyncProducer } from "./facebook-sync.producer";
import { WorkflowProducer } from "./workflow.producer";
import { FacebookProducer } from "./facebook.producer";
import { ReportProducer } from "./report.producer";
import { TelesaleProducer } from "./telesale.producer";
import { NotificationProducer } from "./notification.producer";
import { AccountingProducer } from "./accounting.producer";

@Module({
  imports: [BullModule.registerQueue(...QueueConfigs)],
  providers: [
    {
      provide: FlowProducer,
      inject: [getQueueToken(QUEUES.FACEBOOK_SYNC)],
      useFactory: (queue: Queue) => {
        const conn = (queue as any).opts?.connection ?? (queue as any).client;
        return new FlowProducer({
          connection: conn,
          prefix: PREFIX_QUEUE,
        });
      },
    },
    FacebookSyncProducer,
    FacebookProducer,
    WorkflowProducer,
    ReportProducer,
    TelesaleProducer,
    NotificationProducer,
    AccountingProducer,
  ],
  exports: [
    FlowProducer,
    FacebookSyncProducer,
    FacebookProducer,
    WorkflowProducer,
    ReportProducer,
    TelesaleProducer,
    NotificationProducer,
    AccountingProducer,
  ],
})
export class ProducersModule {}
