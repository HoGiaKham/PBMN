import { Injectable } from "@nestjs/common";
import { WebhookLog } from "../../domain/models/webhook-log.model";
import { WebhookLogWebhookDbRepository } from "../../domain/repositories/webhook-log-webhook-db.repository";

/**
 * Use case: Lấy webhook log theo ID
 */
@Injectable()
export class GetWebhookLogByIdUseCase {
  constructor(private readonly webhookDbRepo: WebhookLogWebhookDbRepository) {}

  async execute(id: string): Promise<WebhookLog | null> {
    const row = await this.webhookDbRepo.findById(id);
    if (!row) {
      return null;
    }

    return this.mapRowToEntity(row);
  }

  /**
   * Map database row to WebhookLog entity
   */
  private mapRowToEntity(row: {
    id: string;
    source: string;
    event: string | null;
    payload: Record<string, any>;
    metadata: Record<string, any> | null;
    created_at: Date;
    updated_at: Date;
  }): WebhookLog {
    return {
      id: row.id,
      source: row.source,
      event: row.event,
      payload: row.payload,
      metadata: row.metadata,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }
}
