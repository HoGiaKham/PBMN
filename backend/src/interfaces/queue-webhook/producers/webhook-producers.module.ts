import { BullModule } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { QueueConfigs } from "../configs/queue.config";
import { FacebookWebhookProducer } from "./facebook-webhook.producer";

@Module({
  imports: [BullModule.registerQueue(...QueueConfigs)],
  providers: [ 
    FacebookWebhookProducer,
  ],
  exports: [
    FacebookWebhookProducer,
  ],
})
export class WebhookProducersModule {}
