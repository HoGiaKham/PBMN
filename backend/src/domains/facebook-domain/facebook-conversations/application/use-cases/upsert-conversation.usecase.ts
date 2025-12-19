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
  }): Promise<ConversationEntity> {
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
          direction: data.direction,
          ...(data.userName && { userName: data.userName }),
          ...(data.referral && { referral: mergedReferral }),
          ...(data.phoneNumbers && { phoneNumbers: data.phoneNumbers }),
        },
      );

      // Reload entity sau khi update để có dữ liệu mới nhất
      const updated = await this.conversationRepo.findOne({
        where: { id: existing.id },
      });

      if (!updated) {
        throw new Error(
          `Failed to reload conversation after update: ${existing.id}`,
        );
      }

      return updated;
    } else {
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
        referral: data.referral, 
        phoneNumbers: data.phoneNumbers,
      });

      // Query lại để lấy entity đã insert
      const inserted = await this.conversationRepo.findOne({
        where: { id: insertResult.identifiers[0].id },
      });

      if (!inserted) {
        throw new Error(
          `Failed to find conversation after insert: ${insertResult.identifiers[0].id}`,
        );
      }

      return inserted;
    }
  }
}
