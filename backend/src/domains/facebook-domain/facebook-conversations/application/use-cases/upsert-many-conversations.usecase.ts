import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { Repository } from "typeorm";

/**
 * Use case: Upsert nhiều conversations một lượt
 * Sử dụng raw SQL với INSERT ... ON CONFLICT DO UPDATE (PostgreSQL syntax)
 * Implements retry logic cho deadlock errors
 */
@Injectable()
export class UpsertManyConversationsUseCase {
  private readonly logger = new Logger(UpsertManyConversationsUseCase.name);

  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
  ) {}

  async execute(
    conversations: {
      conversationId: string;
      psid: string;
      userName?: string;
      snippet?: string;
      unreadCount?: number;
      lastMessageAt?: Date;
      channelId: string;
    }[],
  ): Promise<void> {
    if (conversations.length === 0) return;

    const MAX_RETRIES = 3;
    const BATCH_SIZE = 25; // Smaller batches to reduce deadlock probability

    // Sort by conversationId để consistent lock ordering
    const sorted = [...conversations].sort((a, b) =>
      a.conversationId.localeCompare(b.conversationId),
    );

    // Process in smaller batches
    for (let i = 0; i < sorted.length; i += BATCH_SIZE) {
      const batch = sorted.slice(i, i + BATCH_SIZE);
      await this.upsertBatchWithRetry(batch, MAX_RETRIES);

      // Small delay between batches để giảm contention
      if (i + BATCH_SIZE < sorted.length) {
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    }
  }

  /**
   * Upsert một batch với retry logic cho deadlock
   */
  private async upsertBatchWithRetry(
    conversations: Array<{
      conversationId: string;
      psid: string;
      userName?: string;
      snippet?: string;
      unreadCount?: number;
      lastMessageAt?: Date;
      channelId: string;
    }>,
    maxRetries: number,
  ): Promise<void> {
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        // Build values cho bulk insert - sử dụng parameterized query để tránh SQL injection
        // ID sẽ được tự động tạo bởi PostgreSQL (gen_random_uuid() hoặc uuidv7() function)
        // is_read được tính tự động: nếu unread_count > 0 thì false, ngược lại true
        const values = conversations
          .map((conv, index) => {
            const baseIndex = index * 7; // 7 parameters per row (không có ID)
            return `(gen_random_uuid(), $${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, CASE WHEN $${baseIndex + 5} > 0 THEN false ELSE true END, NOW(), NOW())`;
          })
          .join(",\n");

        // Build parameters array
        const parameters: any[] = [];
        conversations.forEach((conv) => {
          parameters.push(
            conv.conversationId,
            conv.psid,
            conv.userName ?? null,
            conv.snippet ?? null,
            conv.unreadCount ?? 0,
            conv.lastMessageAt ?? null,
            conv.channelId,
          );
        });

        const sql = `
          INSERT INTO conversation 
            (id, conversation_id, psid, user_name, snippet, unread_count, last_message_at, channel_id, is_read, created_at, updated_at)
          VALUES ${values}
          ON CONFLICT (conversation_id, channel_id) 
          DO UPDATE SET
            user_name = EXCLUDED.user_name,
            snippet = EXCLUDED.snippet,
            unread_count = EXCLUDED.unread_count,
            last_message_at = EXCLUDED.last_message_at,
            psid = EXCLUDED.psid,
            is_read = CASE WHEN EXCLUDED.unread_count > 0 THEN false ELSE true END,
            updated_at = NOW()
        `;

        await this.conversationRepo.query(sql, parameters);
        return; // Success, exit retry loop
      } catch (error) {
        // PostgreSQL deadlock error codes: 40P01
        const isDeadlock =
          error.message?.includes("deadlock") ||
          error.message?.includes("Deadlock") ||
          error.code === "40P01" ||
          error.code === "ER_LOCK_DEADLOCK";

        // Primary key violation (23505) - ID conflict (rất hiếm với UUID v7)
        // Lỗi này xảy ra khi ID mới trùng với ID đã có trong database
        const isPrimaryKeyConflict =
          error.code === "23505" &&
          (error.message?.includes('violates unique constraint "PK_') ||
            error.message?.includes(
              'duplicate key value violates unique constraint "conversation_pkey"',
            ));

        if (isDeadlock && attempt < maxRetries - 1) {
          // Exponential backoff: 100ms, 200ms, 400ms
          const delay = 100 * Math.pow(2, attempt);
          this.logger.warn(
            `[UpsertMany] Deadlock detected, retrying in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          attempt++;
        } else if (isPrimaryKeyConflict && attempt < maxRetries - 1) {
          // ID conflict - generate lại IDs và retry
          const delay = 50 * Math.pow(2, attempt);
          this.logger.warn(
            `[UpsertMany] Primary key conflict detected (ID collision), retrying with new IDs in ${delay}ms (attempt ${attempt + 1}/${maxRetries})`,
          );
          await new Promise((resolve) => setTimeout(resolve, delay));
          attempt++;
        } else {
          // Không phải deadlock/conflict hoặc đã hết retries
          this.logger.error(
            `[UpsertMany] Failed to upsert conversations: ${error.message}`,
            error.stack,
          );
          throw error;
        }
      }
    }
  }
}
