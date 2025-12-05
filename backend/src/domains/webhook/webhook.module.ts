import { Module } from "@nestjs/common";
import { WebhookDatabaseModule } from "src/infrastructure/database/webhook-database.module";
import { WebhookLogWebhookDbRepository } from "./repositories/webhook-log-webhook-db.repository";
import { WebhookController } from "./webhook.controller";
import { WebhookService } from "./webhook.service";

@Module({
  imports: [WebhookDatabaseModule],
  providers: [WebhookService, WebhookLogWebhookDbRepository],
  controllers: [WebhookController],
  exports: [WebhookService],
})
export class WebhookModule { }
