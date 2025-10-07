import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { PaginatedQuery } from "src/shared/dtos/paginated-query.dto";
import { PaginatedResult } from "src/shared/dtos/paginated-result.dto";

@Injectable()
export class FacebookConversationService {
  constructor(
    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
  ) { }

  async getByChannelId(
    channelId: number,
    query: PaginatedQuery,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    const { page = 1, limit = 50 } = query;

    const [data, total] = await this.conversationRepo.findAndCount({
      where: { channelId },
      order: { lastMessageAt: "DESC" },
      relations: ["assignee"],
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data,
      total,
      page,
      limit,
    };
  }



  async getByGroupIds(
    groupIds: number[],
    query: PaginatedQuery,
  ): Promise<PaginatedResult<FacebookConversationEntity>> {
    if (!Array.isArray(groupIds) || groupIds.length === 0) {
      return {
        data: [],
        total: 0,
        page: query.page ?? 1,
        limit: query.limit ?? 50,
      };
    }

    const { page = 1, limit = 50 } = query;

    const qb = this.conversationRepo
      .createQueryBuilder("c")
      .leftJoinAndSelect("c.assignee", "assignee")
      .where("c.channelId IN (:...ids)", { ids: groupIds })
      .orderBy("c.lastMessageAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [data, total] = await qb.getManyAndCount();

    return {
      data,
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
   * Tạo hoặc cập nhật conversation dựa vào conversationId + channelId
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
   * Upsert nhiều conversations một lượt (dùng Promise.all)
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
   * Cập nhật conversation khi nhận được tin nhắn mới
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
}
