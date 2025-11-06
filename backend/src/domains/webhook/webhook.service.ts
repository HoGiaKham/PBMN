import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { WebhookLog } from "./entities/webhook-log.entity";
import { FacebookProducer } from "src/interfaces/queue/producers/facebook.producer";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class WebhookService {
  constructor(
    @InjectRepository(WebhookLog)
    private readonly repo: Repository<WebhookLog>,
    private readonly producer: FacebookProducer,
  ) {}

  async handleWebhook(source: string, payload: any) {
    return await this.producer.enqueueWebhook({ source, payload });
  }

  async handleWebhookLog(source: string, payload: any, event?: string) {
    const log = this.repo.create({ source, event, payload });
    await this.repo.save(log);

    return log;
  }

  async updateWebhookLog(
    id: number,
    updates: { event?: string; metadata?: Record<string, any> },
  ) {
    await this.repo.update(id, updates);
  }

  async getWebhookLogById(id: number): Promise<WebhookLog | null> {
    return await this.repo.findOne({ where: { id } });
  }

  /**
   * Lấy danh sách webhook log có phân trang, sắp xếp theo createdAt DESC
   */
  async getWebhookLogs(
    page = 1,
    limit = 20,
    filters?: { source?: string; event?: string; search?: string },
  ): Promise<PaginatedResult<WebhookLog>> {
    const qb = this.repo
      .createQueryBuilder("log")
      .orderBy("log.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    if (filters?.source) {
      qb.andWhere("log.source = :source", { source: filters.source.trim() });
    }

    if (filters?.event) {
      qb.andWhere("log.metadata LIKE :event", {
        event: `%${filters.event.trim()}%`,
      });
    }

    if (filters?.search) {
      // Decode the search parameter to handle escaped characters from frontend
      const decodedSearch = decodeURIComponent(filters.search.trim());

      // Use JSON_EXTRACT with LIKE for more reliable JSON searching
      qb.andWhere("JSON_EXTRACT(log.payload, '$') LIKE :search", {
        search: `%${decodedSearch}%`,
      });
    }

    const [items, total] = await qb.getManyAndCount();

    return {
      data: items,
      total,
      page,
      limit,
    };
  }
}
