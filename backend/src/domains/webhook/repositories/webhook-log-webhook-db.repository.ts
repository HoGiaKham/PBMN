import { Inject, Injectable } from "@nestjs/common";
import { Pool } from "pg";
import { WEBHOOK_DATABASE_POOL } from "src/infrastructure/database/webhook-database.provider";

export interface CreateWebhookLogDto {
  source: string;
  event?: string;
  payload: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface UpdateWebhookLogDto {
  event?: string;
  metadata?: Record<string, any>;
}

export interface WebhookLogRow {
  id: string;
  source: string;
  event: string | null;
  payload: Record<string, any>;
  metadata: Record<string, any> | null;
  created_at: Date;
  updated_at: Date;
}

/**
 * Repository để ghi webhook_log vào webhook database chuyên dụng
 * Sử dụng raw SQL queries với pg Pool để tối ưu performance
 */
@Injectable()
export class WebhookLogWebhookDbRepository {
  constructor(
    @Inject(WEBHOOK_DATABASE_POOL)
    private readonly pool: Pool,
  ) {}

  /**
   * Tạo webhook log mới
   */
  async create(dto: CreateWebhookLogDto): Promise<string> {
    const result = await this.pool.query<{ id: string }>(
      `INSERT INTO webhook_log (source, event, payload, metadata, created_at, updated_at)
       VALUES ($1, $2, $3, $4, NOW(), NOW())
       RETURNING id`,
      [
        dto.source,
        dto.event || null,
        JSON.stringify(dto.payload),
        dto.metadata ? JSON.stringify(dto.metadata) : null,
      ],
    );

    return result.rows[0].id;
  }

  /**
   * Cập nhật webhook log
   */
  async update(id: string, dto: UpdateWebhookLogDto): Promise<void> {
    const updates: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (dto.event !== undefined) {
      updates.push(`event = $${paramIndex}`);
      values.push(dto.event || null);
      paramIndex++;
    }

    if (dto.metadata !== undefined) {
      updates.push(`metadata = $${paramIndex}`);
      values.push(dto.metadata ? JSON.stringify(dto.metadata) : null);
      paramIndex++;
    }

    if (updates.length === 0) {
      return;
    }

    updates.push(`updated_at = NOW()`);
    const whereParamIndex = paramIndex;
    values.push(id);

    await this.pool.query(
      `UPDATE webhook_log 
       SET ${updates.join(", ")} 
       WHERE id = $${whereParamIndex}`,
      values,
    );
  }

  /**
   * Lấy webhook log theo ID
   */
  async findById(id: string): Promise<WebhookLogRow | null> {
    const result = await this.pool.query<WebhookLogRow>(
      `SELECT id, source, event, payload, metadata, created_at, updated_at
       FROM webhook_log
       WHERE id = $1`,
      [id],
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      ...row,
      payload:
        typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload,
      metadata:
        row.metadata && typeof row.metadata === "string"
          ? JSON.parse(row.metadata)
          : row.metadata,
    };
  }

  /**
   * Lấy danh sách webhook logs với pagination
   * Không trả về total, frontend sẽ check rows.length < limit để biết đã hết dữ liệu
   */
  async findMany(options: {
    page?: number;
    limit?: number;
    source?: string;
    event?: string;
    events?: string; // Filter theo event trong metadata.events array
    search?: string;
  }): Promise<{ rows: WebhookLogRow[] }> {
    const page = options.page || 1;
    const limit = options.limit || 20;
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const params: any[] = [];
    let paramIndex = 1;

    if (options.source) {
      conditions.push(`source = $${paramIndex}`);
      params.push(options.source);
      paramIndex++;
    }

    if (options.event) {
      conditions.push(`event = $${paramIndex}`);
      params.push(options.event);
      paramIndex++;
    }

    // Filter theo events trong metadata.events array
    if (options.events) {
      conditions.push(`metadata->'events' @> $${paramIndex}::jsonb`);
      params.push(JSON.stringify([options.events]));
      paramIndex++;
    }

    if (options.search) {
      conditions.push(`payload::text ILIKE $${paramIndex}`);
      params.push(`%${options.search}%`);
      paramIndex++;
    }

    const whereClause =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    // Get rows (limit + 1 để check xem còn dữ liệu không)
    const selectParams = [...params, limit + 1, offset];
    const limitParamIndex = paramIndex;
    const offsetParamIndex = paramIndex + 1;
    const result = await this.pool.query<WebhookLogRow>(
      `SELECT id, source, event, payload, metadata, created_at, updated_at
       FROM webhook_log
       ${whereClause}
       ORDER BY created_at DESC
       LIMIT $${limitParamIndex} OFFSET $${offsetParamIndex}`,
      selectParams,
    );

    // Chỉ trả về số lượng rows bằng limit (bỏ row thừa nếu có)
    const rows = result.rows.slice(0, limit).map((row) => ({
      ...row,
      payload:
        typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload,
      metadata:
        row.metadata && typeof row.metadata === "string"
          ? JSON.parse(row.metadata)
          : row.metadata,
    }));

    return { rows };
  }
}
