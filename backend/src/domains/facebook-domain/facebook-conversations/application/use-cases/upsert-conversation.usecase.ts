import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";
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
  ) { }

  async execute(data: {
    psid: string;
    conversationId: string;
    channelId: string;
    userName?: string;
    snippet?: string;
    unreadCount?: number;
    lastMessageAt?: Date;
    conversationType?: "inbox" | "comment";
    direction?: "inbound" | "outbound";
    referral?: {
      source?: string;
      adId?: string;
      postId?: string;
      commentId?: string;
      createdTime: Date;
    }[];
    phoneNumbers?: PhoneNumberVariants;
  }): Promise<void> {
    const existing = await this.conversationRepo.findOne({
      where: {
        conversationId: data.conversationId,
        channelId: data.channelId,
      },
    });

    if (existing) {
      // Merge referral: push vào mảng có sẵn thay vì thay thế
      const mergedReferral = [
        ...(existing.referral || []),
        ...(data.referral || []),
      ];

      await this.conversationRepo.update(
        { id: existing.id },
        {
          snippet: data.snippet,
          unreadCount: data.unreadCount ?? 0,
          isRead: (data.unreadCount ?? 0) > 0 ? false : true,
          lastMessageAt: data.lastMessageAt,
          userName: data.userName,
          direction: data.direction,
          ...(data.referral && { referral: mergedReferral }),
          ...(data.phoneNumbers && { phoneNumbers: data.phoneNumbers }),
        },
      );
    } else {
      await this.conversationRepo.insert({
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
        referral: data.referral, 
        phoneNumbers: data.phoneNumbers,
      });
    }
  }
}
