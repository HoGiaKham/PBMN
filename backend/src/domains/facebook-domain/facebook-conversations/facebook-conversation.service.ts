import { Injectable, Inject } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { GetConversationsByChannelDto, GetConversationsByIdsDto } from "./dto/get-conversation.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { HttpService } from "@nestjs/axios";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import {
  IConversationTagPivotRepository,
  ConversationTagPivotRepositoryToken
} from "src/domains/conversation-tags/repositories/conversation-tag-pivot.repository.interface";

/**
 * Service quản lý conversations Facebook Messenger
 * Chức năng: CRUD conversations, search, đồng bộ từ Facebook, quản lý unread count
 */
@Injectable()
export class FacebookConversationService {
  constructor(
    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
    private readonly httpService: HttpService,
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly tagPivotRepository: IConversationTagPivotRepository,
  ) { }

  /**
   * Enrich conversations với tags
   * Giữ entity instance, chỉ gán thêm property tags
   * Dùng repository trực tiếp thay vì gọi service để tránh dependency phức tạp
   */
  private async enrichWithTags(
    conversations: FacebookConversationEntity[],
  ): Promise<FacebookConversationEntity[]> {
    return Promise.all(
      conversations.map(async (conv) => {
        const pivots = await this.tagPivotRepository.findByConversationId(conv.id);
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
    channelIds: number[],
    query: GetConversationsByChannelDto | GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: query.page ?? 1,
        limit: query.limit ?? 50,
      };
    }

    const { page = 1, limit = 50, search, tagIds } = query;

    const qb = this.conversationRepo
      .createQueryBuilder("c")
      .leftJoinAndSelect("c.channel", "channel")
      .where("c.channelId IN (:...channelIds)", { channelIds });

    // Xử lý search text nếu có
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      qb.andWhere(
        "(c.userName LIKE :search OR channel.providerName LIKE :search OR CAST(c.channelId AS CHAR) LIKE :search)",
        { search: searchTerm },
      );
    }

    // Xử lý filter theo tags nếu có (AND logic - conversation phải có TẤT CẢ các tags)
    if (tagIds && tagIds.length > 0) {
      qb.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .select("ct.conversationId")
          .from("conversation_tags", "ct")
          .where("ct.conversationId = c.id")
          .andWhere("ct.tagId IN (:...tagIds)", { tagIds })
          .groupBy("ct.conversationId")
          .having("COUNT(DISTINCT ct.tagId) = :tagCount", {
            tagCount: tagIds.length,
          })
          .getQuery();
        return `c.id IN ${subQuery}`;
      });
    }

    // Optimized sorting: inbound messages first, then by last message time
    // Uses the new indexes for better performance
    qb.orderBy("c.lastInboundMessageAt", "DESC")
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
   * Lấy danh sách conversations theo channel ID
   * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
   * Search logic: AND giữa search text và tagIds
   */
  async getByChannelId(
    channelId: number,
    query: GetConversationsByChannelDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    return this.getConversationsCore([channelId], query);
  }

  /**
   * Lấy danh sách conversations theo nhiều channel IDs (multi-chat)
   * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
   * Search logic: AND giữa search text và tagIds
   */
  async getByGroupIds(
    groupIds: number[],
    query: GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    return this.getConversationsCore(groupIds, query);
  }

  /**
   * Get conversations with phone numbers (optimized with indexes)
   */
  async getConversationsWithPhoneNumbers(
    channelIds: number[],
    query: GetConversationsByChannelDto | GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: query.page ?? 1,
        limit: query.limit ?? 50,
      };
    }

    const { page = 1, limit = 50, search, tagIds } = query;

    const qb = this.conversationRepo
      .createQueryBuilder("c")
      .leftJoinAndSelect("c.channel", "channel")
      .where("c.channelId IN (:...channelIds)", { channelIds })
      .andWhere("JSON_LENGTH(c.phoneNumbers) > 0"); // Has phone numbers

    // Apply same search and tag filters as core method
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      qb.andWhere(
        "(c.userName LIKE :search OR channel.providerName LIKE :search OR CAST(c.channelId AS CHAR) LIKE :search)",
        { search: searchTerm },
      );
    }

    if (tagIds && tagIds.length > 0) {
      qb.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .select("ct.conversationId")
          .from("conversation_tags", "ct")
          .where("ct.conversationId = c.id")
          .andWhere("ct.tagId IN (:...tagIds)", { tagIds })
          .groupBy("ct.conversationId")
          .having("COUNT(DISTINCT ct.tagId) = :tagCount", {
            tagCount: tagIds.length,
          })
          .getQuery();
        return `c.id IN ${subQuery}`;
      });
    }

    // Optimized sorting using indexes
    qb.orderBy("c.lastInboundMessageAt", "DESC", "NULLS LAST")
      .addOrderBy("c.lastMessageAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    const enrichedData = await this.enrichWithTags(data);

    return {
      data: enrichedData,
      total,
      page,
      limit,
    };
  }

  /**
   * Get conversations without phone numbers (optimized with indexes)
   */
  async getConversationsWithoutPhoneNumbers(
    channelIds: number[],
    query: GetConversationsByChannelDto | GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: query.page ?? 1,
        limit: query.limit ?? 50,
      };
    }

    const { page = 1, limit = 50, search, tagIds } = query;

    const qb = this.conversationRepo
      .createQueryBuilder("c")
      .leftJoinAndSelect("c.channel", "channel")
      .where("c.channelId IN (:...channelIds)", { channelIds })
      .andWhere("(c.phoneNumbers IS NULL OR JSON_LENGTH(c.phoneNumbers) = 0)"); // No phone numbers

    // Apply same search and tag filters as core method
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      qb.andWhere(
        "(c.userName LIKE :search OR channel.providerName LIKE :search OR CAST(c.channelId AS CHAR) LIKE :search)",
        { search: searchTerm },
      );
    }

    if (tagIds && tagIds.length > 0) {
      qb.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .select("ct.conversationId")
          .from("conversation_tags", "ct")
          .where("ct.conversationId = c.id")
          .andWhere("ct.tagId IN (:...tagIds)", { tagIds })
          .groupBy("ct.conversationId")
          .having("COUNT(DISTINCT ct.tagId) = :tagCount", {
            tagCount: tagIds.length,
          })
          .getQuery();
        return `c.id IN ${subQuery}`;
      });
    }

    // Optimized sorting using indexes
    qb.orderBy("c.lastInboundMessageAt", "DESC", "NULLS LAST")
      .addOrderBy("c.lastMessageAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    const enrichedData = await this.enrichWithTags(data);

    return {
      data: enrichedData,
      total,
      page,
      limit,
    };
  }

  /**
   * Get conversations by direction (inbound/outbound) - optimized with indexes
   */
  async getConversationsByDirection(
    channelIds: number[],
    direction: "inbound" | "outbound",
    query: GetConversationsByChannelDto | GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    if (!Array.isArray(channelIds) || channelIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: query.page ?? 1,
        limit: query.limit ?? 50,
      };
    }

    const { page = 1, limit = 50, search, tagIds } = query;

    const qb = this.conversationRepo
      .createQueryBuilder("c")
      .leftJoinAndSelect("c.channel", "channel")
      .where("c.channelId IN (:...channelIds)", { channelIds })
      .andWhere("c.direction = :direction", { direction }); // Uses direction index

    // Apply same search and tag filters as core method
    if (search && search.trim()) {
      const searchTerm = `%${search.trim()}%`;
      qb.andWhere(
        "(c.userName LIKE :search OR channel.providerName LIKE :search OR CAST(c.channelId AS CHAR) LIKE :search)",
        { search: searchTerm },
      );
    }

    if (tagIds && tagIds.length > 0) {
      qb.andWhere((qb) => {
        const subQuery = qb
          .subQuery()
          .select("ct.conversationId")
          .from("conversation_tags", "ct")
          .where("ct.conversationId = c.id")
          .andWhere("ct.tagId IN (:...tagIds)", { tagIds })
          .groupBy("ct.conversationId")
          .having("COUNT(DISTINCT ct.tagId) = :tagCount", {
            tagCount: tagIds.length,
          })
          .getQuery();
        return `c.id IN ${subQuery}`;
      });
    }

    // Optimized sorting using indexes
    qb.orderBy("c.lastInboundMessageAt", "DESC", "NULLS LAST")
      .addOrderBy("c.lastMessageAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();
    const enrichedData = await this.enrichWithTags(data);

    return {
      data: enrichedData,
      total,
      page,
      limit,
    };
  }

  /**
   * Lấy danh sách conversation theo PSID (Facebook user ID)
   */
  async getByPsid(psid: string): Promise<FacebookConversationEntity | null> {
    return this.conversationRepo.findOne({
      where: { psid },
    });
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
    channelId: number;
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
   * Sử dụng Promise.all để xử lý song song, tăng tốc độ
   */
  async upsertMany(
    conversations: {
      conversationId: string;
      psid: string;
      userName?: string;
      snippet?: string;
      unreadCount?: number;
      lastMessageAt?: Date;
      channelId: number;
    }[],
  ): Promise<void> {
    if (conversations.length === 0) return;
    await Promise.all(
      conversations.map((conv) => this.upsertConversation(conv)),
    );
    // await this.conversationRepo
    //   .createQueryBuilder()
    //   .insert()
    //   .into(FacebookConversationEntity)
    //   .values(conversations)
    //   .orUpdate(
    //     [
    //       "userName",
    //       "snippet",
    //       "unreadCount",
    //       "lastMessageAt",
    //       "psid", // optional: nếu muốn update psid khi có thay đổi
    //     ],
    //     ["conversationId", "channelId"], // cột để xác định trùng
    //   )
    //   .execute();
  }

  /**
   * Cập nhật conversation khi nhận được tin nhắn mới (từ webhook)
   * Logic khác nhau theo direction:
   * - Inbound (khách gửi): tăng unreadCount, đánh dấu chưa đọc (isRead = false)
   * - Outbound (page gửi): giữ nguyên unreadCount, đánh dấu đã đọc (isRead = true)
   */
  async updateConversationOnNewMessage(data: {
    conversationId: number;
    snippet: string;
    lastMessageAt: Date;
    direction: "inbound" | "outbound";
  }): Promise<FacebookConversationEntity> {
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
    conversationId: number;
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
  async markAsRead(conversationId: number): Promise<FacebookConversationEntity> {
    const conversation = await this.conversationRepo.findOne({
      where: { id: conversationId },
    });

    if (!conversation) {
      throw new Error("Conversation not found");
    }

    // Reset unreadCount và đánh dấu đã đọc
    conversation.unreadCount = 0;
    conversation.isRead = true;

    const updatedConversation = await this.conversationRepo.save(conversation);

    // Populate tags - dùng repository trực tiếp
    const pivots = await this.tagPivotRepository.findByConversationId(conversationId);
    const tags = pivots.map((pivot) => pivot.tag);
    (updatedConversation as any).tags = tags;

    return updatedConversation;
  }

  /**
   * Lấy conversation từ Facebook API theo pageId và psid
   * Dùng để tìm Facebook conversation ID khi tạo conversation mới
   */
  async getConversationsFromFacebookByPageId(
    pageId: string,
    accessToken: string,
    psid: string,
  ) {
    try {
      const fields =
        "id,snippet,unread_count,updated_time,participants,senders";
      const url = `${FACEBOOK_GRAPH_API_URL}/${pageId}/conversations`;

      const { data } = await this.httpService.axiosRef.get(url, {
        params: {
          access_token: accessToken,
          fields: fields,
        },
      });

      if (!data?.data) return null;

      // ✅ Lọc conversation có chứa psid trong participants hoặc senders
      const matched = data.data.find((conversation: any) => {
        const participants = conversation.participants?.data || [];
        const senders = conversation.senders?.data || [];

        const inParticipants = participants.some((p: any) => p.id === psid);
        const inSenders = senders.some((s: any) => s.id === psid);

        return inParticipants || inSenders;
      });

      return matched || null;
    } catch (error) {
      handleFacebookApiError(error);
      return null;
    }
  }

  /**
   * Update conversation phone numbers
   */
  async updateConversationPhoneNumbers(
    conversationId: number,
    phoneNumbers: string[],
  ): Promise<void> {
    await this.conversationRepo.update(conversationId, {
      phoneNumbers: phoneNumbers,
    });
  }

  /**
   * Update last inbound message timestamp
   */
  async updateLastInboundMessageAt(
    conversationId: number,
    lastInboundMessageAt: Date,
  ): Promise<void> {
    await this.conversationRepo.update(conversationId, {
      lastInboundMessageAt: lastInboundMessageAt,
    });
  }

  /**
   * Get conversation by ID
   */
  async getById(id: number): Promise<FacebookConversationEntity | null> {
    return this.conversationRepo.findOne({ where: { id } });
  }

  /**
   * Extract phone numbers from message text
   * Supports Vietnamese phone number formats
   */
  extractPhoneNumbers(text: string): string[] {
    if (!text) return [];

    const phonePatterns = [
      /(\+84|84)[0-9]{9,10}/g,        // +84xxxxxxxxx or 84xxxxxxxxx
      /0[0-9]{9,10}/g,                // 0xxxxxxxxx
      /(\+84|84)\s[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // +84 xxx xxx xxx
      /0[0-9]{3}\s[0-9]{3}\s[0-9]{3}/g, // 0xxx xxx xxx
    ];

    const phoneNumbers = new Set<string>();

    phonePatterns.forEach(pattern => {
      const matches = text.match(pattern);
      if (matches) {
        matches.forEach(phone => {
          // Normalize phone number (remove spaces, ensure +84 format)
          const normalized = phone.replace(/\s/g, '');
          if (normalized.startsWith('84') && !normalized.startsWith('+84')) {
            phoneNumbers.add('+' + normalized);
          } else if (normalized.startsWith('0')) {
            phoneNumbers.add('+84' + normalized.substring(1));
          } else {
            phoneNumbers.add(normalized);
          }
        });
      }
    });

    return Array.from(phoneNumbers);
  }

  /**
   * Process new message and update conversation accordingly
   * Handles phone number extraction, inbound message tracking, and conversation updates
   */
  async processNewMessage(
    conversationId: number,
    messageText: string,
    direction: "inbound" | "outbound",
    messageDate: Date,
  ): Promise<void> {
    try {
      // Extract phone numbers from message text
      const phoneNumbers = this.extractPhoneNumbers(messageText);

      if (phoneNumbers.length > 0) {
        // Get current conversation to merge phone numbers
        const currentConversation = await this.getById(conversationId);
        if (currentConversation) {
          const existingPhoneNumbers = currentConversation.phoneNumbers || [];
          const mergedPhoneNumbers = [...new Set([...existingPhoneNumbers, ...phoneNumbers])];

          // Update conversation with new phone numbers
          await this.updateConversationPhoneNumbers(conversationId, mergedPhoneNumbers);
        }
      }

      // Update lastInboundMessageAt if message is inbound
      if (direction === "inbound") {
        await this.updateLastInboundMessageAt(conversationId, messageDate);
      }
    } catch (error) {
      throw new Error(`Failed to process new message: ${error.message}`);
    }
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
    channelId: number;
    conversationType?: "inbox" | "comment";
    direction?: "inbound" | "outbound";
  }): Promise<FacebookConversationEntity> {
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
      const result = await this.getById(existing.id);
      if (!result) throw new Error('Failed to retrieve updated conversation');
      return result;
    } else {
      const insertResult = await this.conversationRepo.insert({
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

      const result = await this.getById(insertResult.identifiers[0].id);
      if (!result) throw new Error('Failed to retrieve created conversation');
      return result;
    }
  }

  /**
   * Batch update conversation with multiple fields in a single query
   * Optimized for performance - updates all fields at once
   */
  async updateConversationBatch(
    conversationId: number,
    updateData: {
      snippet?: string;
      lastMessageAt?: Date;
      direction?: "inbound" | "outbound";
      phoneNumbers?: string[];
      lastInboundMessageAt?: Date;
      unreadCount?: number;
      isRead?: boolean;
    },
  ): Promise<FacebookConversationEntity> {
    // Prepare update object with only provided fields
    const updateFields: any = {};

    if (updateData.snippet !== undefined) updateFields.snippet = updateData.snippet;
    if (updateData.lastMessageAt !== undefined) updateFields.lastMessageAt = updateData.lastMessageAt;
    if (updateData.direction !== undefined) updateFields.direction = updateData.direction;
    if (updateData.phoneNumbers !== undefined) updateFields.phoneNumbers = updateData.phoneNumbers;
    if (updateData.lastInboundMessageAt !== undefined) updateFields.lastInboundMessageAt = updateData.lastInboundMessageAt;
    if (updateData.unreadCount !== undefined) updateFields.unreadCount = updateData.unreadCount;
    if (updateData.isRead !== undefined) updateFields.isRead = updateData.isRead;

    // Single update query
    await this.conversationRepo.update(conversationId, updateFields);

    // Return updated conversation
    const result = await this.getById(conversationId);
    if (!result) throw new Error('Failed to retrieve updated conversation');
    return result;
  }
}
