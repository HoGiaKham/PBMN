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
   * Lấy danh sách conversations theo channel ID
   * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
   * Search logic: AND giữa search text và tagIds
   */
  async getByChannelId(
    channelId: number,
    query: GetConversationsByChannelDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    const { page = 1, limit = 50, search, tagIds } = query;

    const qb = this.conversationRepo
      .createQueryBuilder("c")
      .leftJoinAndSelect("c.assignee", "assignee")
      .leftJoinAndSelect("c.channel", "channel")
      .where("c.channelId = :channelId", { channelId });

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

    // Pagination và sorting
    qb.orderBy("c.lastMessageAt", "DESC")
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
   * Lấy danh sách conversations theo nhiều channel IDs (multi-chat)
   * Hỗ trợ search theo: tên user, tên channel, ID channel, tags
   * Search logic: AND giữa search text và tagIds
   */
  async getByGroupIds(
    groupIds: number[],
    query: GetConversationsByIdsDto,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    if (!Array.isArray(groupIds) || groupIds.length === 0) {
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
      .leftJoinAndSelect("c.assignee", "assignee")
      .leftJoinAndSelect("c.channel", "channel")
      .where("c.channelId IN (:...ids)", { ids: groupIds });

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

    // Pagination và sorting
    qb.orderBy("c.lastMessageAt", "DESC")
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
}
