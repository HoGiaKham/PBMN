import { Injectable } from "@nestjs/common";
import { FacebookProducer } from "src/interfaces/queue/producers/facebook.producer";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { WebhookLogWebhookDbRepository } from "./repositories/webhook-log-webhook-db.repository";
import { WebhookLog } from "./models/webhook-log.model";

@Injectable()
export class WebhookService {
  constructor(
    private readonly webhookDbRepo: WebhookLogWebhookDbRepository,
    private readonly producer: FacebookProducer,
  ) {}

  async handleWebhook(source: string, payload: any) {
    const webhookLogId = await this.webhookDbRepo.create({ source, payload });
    return await this.producer.enqueueWebhook({
      source,
      payload,
      webhookLogId,
    });
  }

  async updateWebhookLog(
    id: string,
    updates: { event?: string; metadata?: Record<string, any> },
  ): Promise<void> {
    await this.webhookDbRepo.update(id, updates);
  }

  async getWebhookLogById(id: string): Promise<WebhookLog | null> {
    const row = await this.webhookDbRepo.findById(id);
    if (!row) {
      return null;
    }

    return this.mapRowToEntity(row);
  }

  /**
   * Lấy danh sách webhook log có phân trang, sắp xếp theo createdAt DESC
   */
  async getWebhookLogs(
    page = 1,
    limit = 20,
    filters?: { source?: string; event?: string; search?: string },
  ): Promise<PaginatedResult<WebhookLog>> {
    const { rows, total } = await this.webhookDbRepo.findMany({
      page,
      limit,
      source: filters?.source,
      event: filters?.event,
      search: filters?.search,
    });

    const items = rows.map((row) => this.mapRowToEntity(row));

    return {
      data: items,
      total,
      page,
      limit,
    };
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
