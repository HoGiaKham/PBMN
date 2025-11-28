import { Module } from "@nestjs/common";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { WebhookDatabaseModule } from "src/infrastructure/database/webhook-database.module";
import { WebhookController } from "./webhook.controller";
import { WebhookService } from "./webhook.service";
import { WebhookLogWebhookDbRepository } from "./repositories/webhook-log-webhook-db.repository";

@Module({
  imports: [WebhookDatabaseModule, ProducersModule],
  providers: [WebhookService, WebhookLogWebhookDbRepository],
  controllers: [WebhookController],
  exports: [WebhookService],
})
export class WebhookModule {}
