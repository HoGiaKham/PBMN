import { Module } from "@nestjs/common";
import { WebhookDatabaseModule } from "src/infrastructure/database/webhook-database.module";
import { WebhookLogWebhookDbRepository } from "./domain/repositories/webhook-log-webhook-db.repository";
import { WebhookController } from "./interface/controllers/webhook.controller";
import { GetWebhookLogsUseCase } from "./application/use-cases/get-webhook-logs.usecase";
import { GetWebhookLogByIdUseCase } from "./application/use-cases/get-webhook-log-by-id.usecase";
import { UpdateWebhookLogUseCase } from "./application/use-cases/update-webhook-log.usecase";

@Module({
  imports: [WebhookDatabaseModule],
  providers: [
    WebhookLogWebhookDbRepository,
    GetWebhookLogsUseCase,
    GetWebhookLogByIdUseCase,
    UpdateWebhookLogUseCase,
  ],
  controllers: [WebhookController],
  exports: [
    WebhookLogWebhookDbRepository,
    GetWebhookLogsUseCase,
    GetWebhookLogByIdUseCase,
    UpdateWebhookLogUseCase,
  ],
})
export class WebhookModule {}
