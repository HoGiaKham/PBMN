import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { Repository } from "typeorm";

/**
 * Use case: Tạo hoặc cập nhật conversation
 * Dùng conversationId + channelId làm unique key
 * Nếu đã tồn tại → update, chưa tồn tại → insert
 */
@Injectable()
export class UpsertConversationUseCase {
  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
  ) {}

  async execute(data: {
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
}
