import { Module } from "@nestjs/common";
import { FacebookWebhookController } from "./facebook-webhook.controller";
import { FacebookWebhookService } from "./facebook-webhook.service";
import { WebhookModule } from "src/domains/webhook/webhook.module";

@Module({
  imports: [WebhookModule],
  controllers: [FacebookWebhookController],
  providers: [FacebookWebhookService],
})
export class FacebookWebhookModule {}
