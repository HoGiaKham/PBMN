import { Injectable } from "@nestjs/common";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { WebhookLog } from "../../domain/models/webhook-log.model";
import { WebhookLogWebhookDbRepository } from "../../domain/repositories/webhook-log-webhook-db.repository";
import { GetWebhookLogsDto } from "../dto/get-webhook-logs.dto";

/**
 * Use case: Lấy danh sách webhook log có phân trang, sắp xếp theo createdAt DESC
 * Không trả về total, frontend sẽ check data.length < limit để biết đã hết dữ liệu
 */
@Injectable()
export class GetWebhookLogsUseCase {
  constructor(private readonly webhookDbRepo: WebhookLogWebhookDbRepository) {}

  async execute(dto: GetWebhookLogsDto): Promise<PaginatedResult<WebhookLog>> {
    const { page = 1, limit = 20, source, event, events, search } = dto;

    const { rows } = await this.webhookDbRepo.findMany({
      page,
      limit,
      source,
      event,
      events,
      search,
    });

    const items = rows.map((row) => this.mapRowToEntity(row));

    return {
      data: items,
      total: items.length, // Trả về số lượng items thực tế, frontend sẽ check < limit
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
