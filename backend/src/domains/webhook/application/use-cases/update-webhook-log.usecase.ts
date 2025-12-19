import { Injectable } from "@nestjs/common";
import { WebhookLogWebhookDbRepository } from "../../domain/repositories/webhook-log-webhook-db.repository";
import { UpdateWebhookLogDto } from "../dto/update-webhook-log.dto";

/**
 * Use case: Cập nhật webhook log
 */
@Injectable()
export class UpdateWebhookLogUseCase {
  constructor(private readonly webhookDbRepo: WebhookLogWebhookDbRepository) {}

  async execute(id: string, dto: UpdateWebhookLogDto): Promise<void> {
    await this.webhookDbRepo.update(id, dto);
  }
}
