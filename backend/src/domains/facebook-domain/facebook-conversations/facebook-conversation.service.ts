import { HttpService } from "@nestjs/axios";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
  ResourceNotFoundException,
  throwFacebookException,
} from "src/common/exceptions";
import { buildPhoneSearchVariants } from "src/common/helper/handle-phone-number.helper";
import { IConversationTagPivotRepository } from "src/domains/conversation-tags/repositories/conversation-tag-pivot.repository.interface";
import { ConversationEntity } from "src/domains/conversation/entities/conversation.entity";
import { UsersService } from "src/domains/users/users.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { In, Repository } from "typeorm";
import { ConversationTagPivotRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetConversationsSearchDto } from "./dto/get-conversation.dto";
import {
  ensurePhoneNumberVariants,
  PhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";

/**
 * Service quản lý conversations Facebook Messenger
 * Chức năng: CRUD conversations, search, đồng bộ từ Facebook, quản lý unread count
 */
@Injectable()
export class FacebookConversationService {
  private readonly logger = new Logger(FacebookConversationService.name);

  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
    private readonly httpService: HttpService,
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly tagPivotRepository: IConversationTagPivotRepository,
    private readonly userService: UsersService,
    private readonly notificationGateway: NotificationGateway,
  ) { }

  /**
   * Enrich conversations với tags
   * Giữ entity instance, chỉ gán thêm property tags
   * Dùng repository trực tiếp thay vì gọi service để tránh dependency phức tạp
   */
  private async enrichWithTags(
    conversations: ConversationEntity[],
  ): Promise<ConversationEntity[]> {
    return Promise.all(
      conversations.map(async (conv) => {
        const pivots = await this.tagPivotRepository.findByConversationId(
          conv.id,
        );
        const tags = pivots.map((pivot) => pivot.tag);
        // Gán trực tiếp vào entity instance thay vì spread để tránh mất entity metadata
        (conv as any).tags = tags;
        return conv;
      }),
    );
  }

  /**
   * Core method to get conversations with optimized query building
   * Reusable logic for both single channel and multi-channel queries
   */
  private async getConversationsCore(
    userId: string,
    channelIds: string[],
    query: GetConversationsSearchDto,
  ): Promise<PaginatedResult<ConversationEntity>> {
    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: query.page ?? 1,
        limit: query.limit ?? 50,
      };
    }

    const {
      page = 1,
      limit = 50,
      search,
      tagIds,
      unread,
      hasPhone,
      readByMe,
      fromDate,
      toDate,
      adId,
    } = query;

    const qb = this.conversationRepo
      .createQueryBuilder("c")
      .leftJoin("c.channel", "channel")
      .leftJoin("c.assignedUser", "assignedUser")
      .leftJoin("c.assignedByUser", "assignedByUser")
      // TypeORM sẽ tự map property names sang column names trong addSelect
      .addSelect([
        "channel.id",
        "channel.providerName",
        "channel.provider",
        "channel.providerId",
      ])
      .addSelect(["assignedUser.id", "assignedUser.fullName"])
      .addSelect(["assignedByUser.id", "assignedByUser.fullName"])
      .where("c.channel_id IN (:...channelIds)", { channelIds });

    // Xử lý search text nếu có
    if (search && search.trim()) {
      const trimmedSearch = search.trim();
      const searchTerm = `%${trimmedSearch}%`;
      const phoneVariants = buildPhoneSearchVariants(trimmedSearch);

      const searchParams: Record<string, string> = {
        search: searchTerm,
      };

      // PostgreSQL: Tìm trong JSON array bằng cách unnest và ILIKE (case-insensitive)
      // phoneNumbers là JSON array, cần unnest để search trong từng phần tử
      // Lưu ý: Dùng column names thực tế (snake_case) trong raw SQL
      // ILIKE là PostgreSQL-specific, case-insensitive search
      // Cần kiểm tra jsonb_typeof để tránh lỗi khi phone_numbers không phải array
      const phoneConditions: string[] = [];

      // Tìm exact match trong phoneNumbers array (case-insensitive)
      // phoneNumbers là array format: [{international, national, raw}, ...]
      // Chỉ extract khi phone_numbers là array để tránh lỗi "cannot extract elements from an object"
      phoneConditions.push(
        `(c.phone_numbers IS NOT NULL AND jsonb_typeof(c.phone_numbers) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.phone_numbers) AS phone_elem WHERE phone_elem->>'international' ILIKE :search OR phone_elem->>'national' ILIKE :search OR phone_elem->>'raw' ILIKE :search))`,
      );

      phoneVariants.forEach((variant, index) => {
        const paramKey = `phoneSearch${index}`;
        searchParams[paramKey] = `%${variant}%`;
        // phoneNumbers là array format: [{international, national, raw}, ...]
        // Chỉ extract khi phone_numbers là array để tránh lỗi "cannot extract elements from an object"
        phoneConditions.push(
          `(c.phone_numbers IS NOT NULL AND jsonb_typeof(c.phone_numbers) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.phone_numbers) AS phone_elem WHERE phone_elem->>'international' ILIKE :${paramKey} OR phone_elem->>'national' ILIKE :${paramKey} OR phone_elem->>'raw' ILIKE :${paramKey}))`,
        );
      });

      qb.andWhere(
        `(${[
          "c.user_name ILIKE :search",
          ...phoneConditions,
        ].join(" OR ")})`,
        searchParams,
      );
    }

    // Xử lý filter theo tags nếu có (OR logic - conversation chỉ cần có tag với globalKey)
    // tagIds ở đây là array of globalKeys (string[])
    if (tagIds && tagIds.length > 0) {
      qb.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .select("ct.conversation_id")
          .from("conversation_tags", "ct")
          .innerJoin("tags", "t", "t.id = ct.tag_id")
          .where("ct.conversation_id = c.id")
          .andWhere("t.global_key IN (:...tagIds)", { tagIds })
          .getQuery();
        return `c.id IN ${subQuery}`;
      });
    }

    // Xử lý filter unread nếu có
    if (unread === true) {
      qb.andWhere("c.is_read = :isRead", { isRead: false });
    }

    // Xử lý filter phone number
    // phone_numbers giờ là array format: [{international, national, raw}, ...]
    if (hasPhone === true) {
      qb.andWhere(
        `c.phone_numbers IS NOT NULL AND jsonb_typeof(c.phone_numbers) = 'array' AND jsonb_array_length(c.phone_numbers) > 0`,
      );
    } else if (hasPhone === false) {
      qb.andWhere(
        `(c.phone_numbers IS NULL OR jsonb_typeof(c.phone_numbers) != 'array' OR jsonb_array_length(c.phone_numbers) = 0)`,
      );
    }

    // Xử lý filter readByMe - conversations mà current user đã xem
    if (readByMe === true) {
      // PostgreSQL: Kiểm tra xem seenBy array có chứa object với userId không
      // Dùng EXISTS với jsonb_array_elements để tìm object có userId trong array
      // Chỉ extract khi seen_by là array để tránh lỗi "cannot extract elements from an object"
      qb.andWhere(
        "(c.seen_by IS NOT NULL AND jsonb_typeof(c.seen_by::jsonb) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.seen_by::jsonb) AS seen WHERE seen->>'userId' = :userId))",
        { userId },
      );
    }

    // Xử lý filter theo khoảng thời gian (lastMessageAt)
    if (fromDate) {
      qb.andWhere("c.last_message_at >= :fromDate", { fromDate });
    }
    if (toDate) {
      qb.andWhere("c.last_message_at <= :toDate", { toDate });
    }

    // Xử lý filter theo adId trong referral
    // referral là JSON array format: [{source, adId, postId}, ...]
    if (adId && adId.trim()) {
      qb.andWhere(
        `(c.referral IS NOT NULL AND jsonb_typeof(c.referral::jsonb) = 'array' AND EXISTS (SELECT 1 FROM jsonb_array_elements(c.referral::jsonb) AS ref_elem WHERE ref_elem->>'adId' = :adId))`,
        { adId: adId.trim() },
      );
    }

    // Optimized sorting for marketing:
    // 1. Customer messages first (lastInboundMessageAt DESC, NULLS LAST)
    // 2. Unread conversations (isRead = false)
    // 3. Recent activity (lastMessageAt DESC)
    // Lưu ý: orderBy dùng property names, TypeORM sẽ tự map sang column names
    qb.orderBy("c.isRead", "ASC")
      .addOrderBy("c.lastInboundMessageAt", "DESC", "NULLS LAST") // false (0) lên trước true (1)
      .addOrderBy("c.lastMessageAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    // Enrich với tags
    const enrichedData = await this.enrichWithTags(data);

    return {
      data: enrichedData,
      total,
      page,
      limit,
    };
  }

  /**
   * Lấy danh sách conversations theo channel ID(s)
   * Hỗ trợ cả single channel (channelId) và multi-channel (channelIds)
   * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
   * Search logic: AND giữa search text và tagIds (tagIds là globalKeys, OR cho các tags)
   */
  async search(
    userId: string,
    query: GetConversationsSearchDto,
  ): Promise<PaginatedResult<ConversationEntity>> {
    // Lấy channelIds từ query: nếu có channelIds thì dùng, không thì dùng [channelId]
    const channelIds = query.channelIds?.length
      ? query.channelIds
      : query.channelId
        ? [query.channelId]
        : [];

    return this.getConversationsCore(userId, channelIds, query);
  }

  /**
   * Lấy danh sách conversation theo PSID (Facebook user ID)
   */
  async getByPsid(psid: string): Promise<ConversationEntity | null> {
    return this.conversationRepo.findOne({
      where: { psid },
    });
  }

  async findExistingConversationIds(
    conversationIds: string[],
    channelId: string,
  ): Promise<string[]> {
    if (!conversationIds.length) {
      return [];
    }

    const existing = await this.conversationRepo.find({
      select: ["conversationId"],
      where: {
        channelId,
        conversationId: In(conversationIds),
      },
    });

    return existing.map((conv) => conv.conversationId);
  }
  /**
   * Tạo hoặc cập nhật conversation
   * Dùng conversationId + channelId làm unique key
   * Nếu đã tồn tại → update, chưa tồn tại → insert
   */
  async upsertConversation(data: {
    conversationId: string;
    psid: string;
    userName?: string;
    snippet?: string;
    unreadCount?: number;
    lastMessageAt?: Date;
    channelId: string;
    conversationType?: "inbox" | "comment";
    direction?: "inbound" | "outbound";
  }): Promise<void> {
    const existing = await this.conversationRepo.findOne({
      where: {
        conversationId: data.conversationId,
        channelId: data.channelId,
      },
    });

    if (existing) {
      await this.conversationRepo.update(
        { id: existing.id },
        {
          snippet: data.snippet,
          unreadCount: data.unreadCount ?? 0,
          lastMessageAt: data.lastMessageAt,
          userName: data.userName,
          direction: data.direction,
        },
      );
    } else {
      await this.conversationRepo.insert({
        conversationId: data.conversationId,
        psid: data.psid,
        userName: data.userName,
        snippet: data.snippet,
        unreadCount: data.unreadCount ?? 0,
        lastMessageAt: data.lastMessageAt,
        channelId: data.channelId,
        conversationType: data.conversationType || "inbox",
        direction: data.direction || "inbound",
      });
    }
  }

  /**
   * Upsert nhiều conversations một lượt
   * Sử dụng raw SQL với INSERT ... ON CONFLICT DO UPDATE (PostgreSQL syntax)
   * Implements retry logic cho deadlock errors
   */
  async upsertMany(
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
        const values = conversations
          .map((conv, index) => {
            const baseIndex = index * 7; // 7 parameters per row (không có ID)
            return `(gen_random_uuid(), $${baseIndex + 1}, $${baseIndex + 2}, $${baseIndex + 3}, $${baseIndex + 4}, $${baseIndex + 5}, $${baseIndex + 6}, $${baseIndex + 7}, NOW(), NOW())`;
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
            (id, conversation_id, psid, user_name, snippet, unread_count, last_message_at, channel_id, created_at, updated_at)
          VALUES ${values}
          ON CONFLICT (conversation_id, channel_id) 
          DO UPDATE SET
            user_name = EXCLUDED.user_name,
            snippet = EXCLUDED.snippet,
            unread_count = EXCLUDED.unread_count,
            last_message_at = EXCLUDED.last_message_at,
            psid = EXCLUDED.psid,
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

  /**
   * Cập nhật conversation khi nhận được tin nhắn mới (từ webhook)
   * Logic khác nhau theo direction:
   * - Inbound (khách gửi): tăng unreadCount, đánh dấu chưa đọc (isRead = false)
   * - Outbound (page gửi): giữ nguyên unreadCount, đánh dấu đã đọc (isRead = true)
   */
  async updateConversationOnNewMessage(data: {
    conversationId: string;
    snippet: string;
    lastMessageAt: Date;
    direction: "inbound" | "outbound";
  }): Promise<ConversationEntity> {
    const conversation = await this.conversationRepo.findOne({
      where: { id: data.conversationId },
    });

    if (!conversation) {
      throw new Error("Conversation not found");
    }

    // Cập nhật snippet và lastMessageAt
    conversation.snippet = data.snippet;
    conversation.lastMessageAt = data.lastMessageAt;

    // Nếu là tin nhắn đến (inbound), tăng unreadCount và đánh dấu chưa đọc
    if (data.direction === "inbound") {
      conversation.unreadCount = (conversation.unreadCount || 0) + 1;
      conversation.isRead = false;
    }
    // Nếu là tin nhắn đi (outbound), không thay đổi unreadCount nhưng đánh dấu đã đọc
    else {
      conversation.isRead = true;
    }

    return this.conversationRepo.save(conversation);
  }

  /**
   * Cập nhật snippet và lastMessageAt của conversation
   * KHÔNG tác động đến unreadCount (dùng cho delivery webhook)
   */
  async updateConversationSnippetOnly(data: {
    conversationId: string;
    snippet: string;
    lastMessageAt: Date;
  }): Promise<void> {
    await this.conversationRepo.update(
      { id: data.conversationId },
      {
        snippet: data.snippet,
        lastMessageAt: data.lastMessageAt,
      },
    );
  }

  /**
   * Đánh dấu conversation đã đọc - reset unreadCount về 0
   * Được gọi khi user mở hộp thoại
   */
  async markAsRead(
    userId: string,
    conversationId: string,
  ): Promise<ConversationEntity> {
    const user = await this.userService.findOne(userId);

    if (!user) {
      throw new ResourceNotFoundException("User not found");
    }

    const conversation = await this.conversationRepo.findOne({
      where: { id: conversationId },
    });

    if (!conversation) {
      throw new ResourceNotFoundException("Conversation not found");
    }

    // Reset unreadCount và đánh dấu đã đọc
    conversation.unreadCount = 0;
    conversation.isRead = true;

    // Cập nhật seenBy - nếu user đã có thì update seenAt, chưa có thì thêm mới
    const existingSeenBy = conversation.seenBy || [];
    const existingUserIndex = existingSeenBy.findIndex(
      (item) => item.userId === user.id,
    );

    if (existingUserIndex >= 0) {
      // User đã có trong list, chỉ cập nhật seenAt
      existingSeenBy[existingUserIndex].fullName = user.fullName;
      existingSeenBy[existingUserIndex].seenAt = new Date();
    } else {
      // User chưa có trong list, thêm mới
      existingSeenBy.push({
        userId: user.id,
        userName: user.username,
        fullName: user.fullName,
        seenAt: new Date(),
      });
    }

    conversation.seenBy = existingSeenBy;
    const updatedConversation = await this.conversationRepo.save(conversation);

    // Populate tags - dùng repository trực tiếp
    const pivots =
      await this.tagPivotRepository.findByConversationId(conversationId);
    const tags = pivots.map((pivot) => pivot.tag);
    (updatedConversation as any).tags = tags;

    return updatedConversation;
  }

  /**
   * Lấy conversation từ Facebook API theo pageId và psid
   * Dùng để tìm Facebook conversation ID khi tạo conversation mới
   * Metadata được set trực tiếp vào object được truyền vào (by reference)
   */
  async getConversationsFromFacebookByPageId(payload: {
    accessToken: string;
    mid: string;
    metadata?: Record<string, any>;
  }): Promise<any> {
    const maxRetries = 10;
    const retryDelay = 3000; // 3 seconds

    // Khởi tạo metadata nếu chưa có
    const metadata = payload.metadata || {};
    if (!metadata.getConversationRetries) {
      metadata.getConversationRetries = [];
    }

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const attemptStartTime = Date.now();
      try {
        const { accessToken, mid } = payload;

        const { data: messageData } = await this.httpService.axiosRef.get(
          `${FACEBOOK_GRAPH_API_URL}/${mid}`,
          {
            params: {
              access_token: accessToken,
              fields: "thread_id",
            },
            headers: { "Cache-Control": "no-store" },
          },
        );

        if (!messageData.thread_id) {
          metadata.getConversationRetries.push({
            attempt,
            success: false,
            reason: "no_thread_id",
            duration: Date.now() - attemptStartTime,
          });
          return null;
        }

        const { data } = await this.httpService.axiosRef.get(
          `${FACEBOOK_GRAPH_API_URL}/${messageData.thread_id}`,
          {
            params: {
              access_token: accessToken,
              fields:
                "id,snippet,unread_count,updated_time,participants,senders",
            },
            headers: { "Cache-Control": "no-store" },
          },
        );

        // Track successful attempt
        metadata.getConversationRetries.push({
          attempt,
          success: true,
          duration: Date.now() - attemptStartTime,
        });

        return data;
      } catch (error) {
        const attemptDuration = Date.now() - attemptStartTime;
        const errorInfo = {
          attempt,
          success: false,
          error: error.message || "Unknown error",
          duration: attemptDuration,
        };

        metadata.getConversationRetries.push(errorInfo);

        if (attempt === maxRetries) {
          // Track final failure
          metadata.getConversationFailure = {
            totalAttempts: maxRetries,
            finalError: error.message || "Unknown error",
            totalDuration: metadata.getConversationRetries.reduce(
              (sum: number, retry: any) => sum + (retry.duration || 0),
              0,
            ),
          };
          // Attach metadata vào error object để có thể truy cập trong catch block
          if (error && typeof error === "object") {
            Object.assign(error, { metadata });
          }
          throwFacebookException(
            error,
            "Không thể lấy thông tin conversation từ Facebook",
          );
        } else {
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
        }
      }
    }
  }

  /**
   * Update conversation phone numbers
   */
  async updateConversationPhoneNumbers(
    conversationId: string,
    phoneNumbers: PhoneNumberVariants,
  ): Promise<void> {
    await this.conversationRepo.update(
      { id: conversationId },
      {
        phoneNumbers: ensurePhoneNumberVariants(phoneNumbers),
      },
    );
  }

  /**
   * Update last inbound message timestamp
   */
  async updateLastInboundMessageAt(
    conversationId: string,
    lastInboundMessageAt: Date,
  ): Promise<void> {
    await this.conversationRepo.update(
      { id: conversationId },
      {
        lastInboundMessageAt: lastInboundMessageAt,
      },
    );
  }

  /**
   * Get conversation by ID
   */
  async getById(id: string): Promise<ConversationEntity | null> {
    return this.conversationRepo.findOne({ where: { id } });
  }

  /**
   * Create or update conversation with proper type and direction
   */
  async createOrUpdateConversation(data: {
    conversationId: string;
    psid: string;
    userName?: string;
    snippet?: string;
    unreadCount?: number;
    lastMessageAt?: Date;
    channelId: string;
    conversationType?: "inbox" | "comment";
    direction?: "inbound" | "outbound";
  }): Promise<ConversationEntity> {
    // Build where condition: channelId là bắt buộc, và (conversationId hoặc psid)
    // Phải có ít nhất một trong hai: conversationId hoặc psid
    if (!data.conversationId && !data.psid) {
      throw new Error("Either conversationId or psid must be provided");
    }

    // Tìm conversation theo channelId + psid (ưu tiên psid vì nó chính xác hơn)
    let existing: ConversationEntity | null = null;

    if (data.psid) {
      // Tìm theo psid + channelId (chính xác nhất)
      existing = await this.conversationRepo.findOne({
        where: {
          channelId: data.channelId,
          psid: data.psid,
          conversationType: data.conversationType || "inbox",
        },
      });
    }

    // Nếu không tìm thấy theo psid và có conversationId, thử tìm theo conversationId
    if (!existing && data.conversationId) {
      existing = await this.conversationRepo.findOne({
        where: {
          channelId: data.channelId,
          conversationId: data.conversationId,
        },
      });
    }

    if (existing) {
      await this.conversationRepo.update(
        { id: existing.id },
        {
          snippet: data.snippet,
          conversationId: data.conversationId ?? existing.conversationId,
          unreadCount: data.unreadCount ?? 0,
          lastMessageAt:
            data.lastMessageAt &&
              existing.lastMessageAt &&
              existing.lastMessageAt < data.lastMessageAt
              ? data.lastMessageAt
              : existing.lastMessageAt,
          userName: data.userName,
          direction: data.direction,
          isRead: (data.unreadCount ?? 0) > 0 ? false : true,
        },
      );
      const result = await this.getById(existing.id);
      if (!result) throw new Error("Failed to retrieve updated conversation");
      return result;
    } else {
      try {
        const insertResult = await this.conversationRepo.insert({
          conversationId: data.conversationId,
          psid: data.psid,
          userName: data.userName,
          snippet: data.snippet,
          unreadCount: data.unreadCount ?? 0,
          isRead: (data.unreadCount ?? 0) > 0 ? false : true,
          lastMessageAt: data.lastMessageAt,
          channelId: data.channelId,
          conversationType: data.conversationType || "inbox",
          direction: data.direction || "inbound",
        });

        const result = await this.getById(insertResult.identifiers[0].id);
        if (!result) throw new Error("Failed to retrieve created conversation");
        return result;
      } catch (error: any) {
        // Xử lý duplicate key error: nếu là unique constraint violation cho (conversationId, channelId)
        const isDuplicateKeyError =
          error.code === "23505" &&
          (error.message?.includes(
            'violates unique constraint "UQ_conversation_conversation_id_channel"',
          ) ||
            error.message?.includes(
              "duplicate key value violates unique constraint",
            ));

        if (isDuplicateKeyError) {
          // Nếu là duplicate key error, query lại conversation đã tồn tại
          this.logger.warn(
            `Duplicate key detected for conversationId=${data.conversationId}, channelId=${data.channelId}. Querying existing conversation.`,
          );

          // Query lại conversation theo conversationId và channelId
          const existingConversation = await this.conversationRepo.findOne({
            where: {
              conversationId: data.conversationId,
              channelId: data.channelId,
            },
          });

          if (existingConversation) {
            // Cập nhật conversation với dữ liệu mới
            await this.conversationRepo.update(
              { id: existingConversation.id },
              {
                snippet: data.snippet,
                unreadCount: data.unreadCount ?? 0,
                lastMessageAt:
                  data.lastMessageAt &&
                    existingConversation.lastMessageAt &&
                    existingConversation.lastMessageAt < data.lastMessageAt
                    ? data.lastMessageAt
                    : existingConversation.lastMessageAt,
                userName: data.userName,
                direction: data.direction,
                isRead: (data.unreadCount ?? 0) > 0 ? false : true,
              },
            );
            const result = await this.getById(existingConversation.id);
            if (!result)
              throw new Error("Failed to retrieve updated conversation");
            return result;
          } else {
            // Nếu không tìm thấy conversation sau khi duplicate key error, throw exception
            throw new Error(
              `Duplicate key error but conversation not found: conversationId=${data.conversationId}, channelId=${data.channelId}`,
            );
          }
        } else {
          // Nếu không phải duplicate key error, throw exception như bình thường
          throw error;
        }
      }
    }
  }

  /**
   * Batch update conversation with multiple fields in a single query
   * Optimized for performance - updates all fields at once
   */
  async updateConversationBatch(
    conversationId: string,
    updateData: {
      conversationId?: string;
      userName?: string;
      snippet?: string;
      lastMessageAt?: Date;
      direction?: "inbound" | "outbound";
      phoneNumbers?: PhoneNumberVariants;
      referral?: {
        source?: string;
        adId?: string;
        postId?: string;
      }[];
      lastInboundMessageAt?: Date;
      unreadCount?: number;
      isRead?: boolean;
    },
  ): Promise<ConversationEntity> {
    // Prepare update object with only provided fields
    const updateFields: any = {};

    if (updateData.snippet !== undefined)
      updateFields.snippet = updateData.snippet;
    if (updateData.lastMessageAt !== undefined)
      updateFields.lastMessageAt = updateData.lastMessageAt;
    if (updateData.direction !== undefined)
      updateFields.direction = updateData.direction;
    if (updateData.phoneNumbers !== undefined)
      updateFields.phoneNumbers = ensurePhoneNumberVariants(
        updateData.phoneNumbers,
      );
    if (updateData.referral !== undefined)
      updateFields.referral = updateData.referral;
    if (updateData.lastInboundMessageAt !== undefined)
      updateFields.lastInboundMessageAt = updateData.lastInboundMessageAt;
    if (updateData.unreadCount !== undefined)
      updateFields.unreadCount = updateData.unreadCount;
    if (updateData.isRead !== undefined)
      updateFields.isRead = updateData.isRead;
    if (updateData.conversationId !== undefined)
      updateFields.conversationId = updateData.conversationId;
    if (updateData.userName !== undefined)
      updateFields.userName = updateData.userName;
    if (updateData.referral !== undefined)
      updateFields.referral = updateData.referral;

    try {
      // Single update query
      await this.conversationRepo.update({ id: conversationId }, updateFields);

      // Return updated conversation
      const result = await this.getById(conversationId);
      if (!result) throw new Error("Failed to retrieve updated conversation");
      return result;
    } catch (error: any) {
      // Xử lý duplicate key error: nếu là unique constraint violation cho (conversationId, channelId)
      const isDuplicateKeyError =
        error.code === "23505" &&
        (error.message?.includes(
          'violates unique constraint "UQ_conversation_conversation_id_channel"',
        ) ||
          error.message?.includes(
            "duplicate key value violates unique constraint",
          ));

      if (isDuplicateKeyError && updateData.conversationId) {
        // Nếu là duplicate key error khi update conversationId, query lại conversation đã tồn tại
        this.logger.warn(
          `Duplicate key detected when updating conversationId=${conversationId} to new conversationId=${updateData.conversationId}. Querying existing conversation.`,
        );

        // Lấy conversation hiện tại để lấy channelId
        const currentConversation = await this.getById(conversationId);
        if (!currentConversation) {
          throw new Error(`Conversation not found: ${conversationId}`);
        }

        // Query lại conversation theo conversationId mới và channelId
        const existingConversation = await this.conversationRepo.findOne({
          where: {
            conversationId: updateData.conversationId,
            channelId: currentConversation.channelId,
          },
        });

        if (existingConversation) {
          // Cập nhật conversation đã tồn tại với dữ liệu mới (trừ conversationId vì đã tồn tại)
          const updateFieldsWithoutConversationId = { ...updateFields };
          delete updateFieldsWithoutConversationId.conversationId;
          await this.conversationRepo.update(
            { id: existingConversation.id },
            updateFieldsWithoutConversationId,
          );
          const result = await this.getById(existingConversation.id);
          if (!result)
            throw new Error("Failed to retrieve updated conversation");
          return result;
        } else {
          // Nếu không tìm thấy conversation sau khi duplicate key error, throw exception
          throw new Error(
            `Duplicate key error but conversation not found: conversationId=${updateData.conversationId}, channelId=${currentConversation.channelId}`,
          );
        }
      } else {
        // Nếu không phải duplicate key error, throw exception như bình thường
        throw error;
      }
    }
  }

  /**
   * Gán conversation cho user
   * POST /facebook/conversations/:conversationId/assign
   * @param conversationId - ID của conversation
   * @param assignedUserId - ID của user được assign (người được gán)
   * @param assignedByUserId - ID của user đi assign (người thực hiện hành động assign)
   */
  async assignConversation(
    conversationId: string,
    assignedUserId: string,
    assignedByUserId: string,
  ): Promise<ConversationEntity> {
    const conversation = await this.getById(conversationId);
    if (!conversation) {
      throw new ResourceNotFoundException("Conversation", conversationId);
    }

    // Validate assigned user exists
    const assignedUser = await this.userService.findOne(assignedUserId);
    if (!assignedUser) {
      throw new ResourceNotFoundException("User", assignedUserId);
    }

    // Validate assignedBy user exists
    const assignedByUser = await this.userService.findOne(assignedByUserId);
    if (!assignedByUser) {
      throw new ResourceNotFoundException("User", assignedByUserId);
    }

    // Update assignment info
    conversation.assignedUserId = assignedUserId;
    conversation.assignedByUserId = assignedByUserId;
    const updated = await this.conversationRepo.save(conversation);

    // Emit socket event đến room của channel
    // Format consistent với tag: truyền user object thay vì chỉ userId và fullName
    const roomId = `channel:${conversation.channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${conversation.channelId}:changes`,
      {
        changes: [
          {
            type: "user",
            verb: "assign",
            conversationId: conversationId,
            user: {
              id: assignedUserId,
              fullName: assignedUser.fullName,
            },
            assignedByUserId: assignedByUserId,
          },
        ],
      } as any,
    );

    return updated;
  }

  /**
   * Bỏ gán conversation (unassign)
   * POST /facebook/conversations/:conversationId/unassign
   */
  async unassignConversation(
    conversationId: string,
  ): Promise<ConversationEntity> {
    const conversation = await this.getById(conversationId);
    if (!conversation) {
      throw new ResourceNotFoundException("Conversation", conversationId);
    }

    // Lưu channelId trước khi update để emit event
    const channelId = conversation.channelId;

    // Remove all assignment info - dùng update để set null
    await this.conversationRepo.update(
      { id: conversationId },
      {
        assignedUserId: null as any,
        assignedByUserId: null as any,
      },
    );
    const updated = await this.getById(conversationId);
    if (!updated) {
      throw new ResourceNotFoundException("Conversation", conversationId);
    }

    // Emit socket event đến room của channel
    const roomId = `channel:${channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:changes`,
      {
        changes: [
          {
            type: "user",
            verb: "unassign",
            conversationId: conversationId,
          },
        ],
      } as any,
    );

    return updated;
  }
}
