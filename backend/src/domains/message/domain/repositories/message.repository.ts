import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";

import { BaseRepository } from "src/common/base/base.repository";
import { MessageEntity } from "../entities/message.entity";
import { MessageType } from "src/shared/enums/message.enums";
import { IMessageRepository } from "./message.repository.interface";

@Injectable()
export class MessageRepository
  extends BaseRepository<MessageEntity>
  implements IMessageRepository {
  constructor(
    @InjectRepository(MessageEntity)
    protected readonly repository: Repository<MessageEntity>,
  ) {
    super(repository);
  }

  async findPaginatedByConversation(
    conversationId: string,
    limit = 50,
    cursor?: Date,
  ): Promise<{ messages: MessageEntity[]; hasMore: boolean }> {
    const qb = this.repository
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .leftJoinAndSelect("message.deletedByUser", "deletedByUser")
      .select([
        "message",
        "user.id",
        "user.username",
        "user.fullName",
        "deletedByUser.id",
        "deletedByUser.fullName",
      ])
      .where("message.conversationId = :conversationId", { conversationId });

    if (cursor) {
      qb.andWhere("message.sentAt < :cursor", { cursor });
    }

    const messages = await qb
      .orderBy("message.sentAt", "DESC")
      .limit(limit + 1)
      .getMany();

    const hasMore = messages.length > limit;
    if (hasMore) {
      messages.pop();
    }

    return {
      messages: messages.reverse(),
      hasMore,
    };
  }

  async findByMessageId(messageId: string): Promise<MessageEntity | null> {
    return this.repository.findOne({ where: { messageId } });
  }

  async upsertMessage(
    data: Partial<MessageEntity>,
  ): Promise<MessageEntity | null> {
    const existingMessage = await this.repository
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select(["message", "user.id", "user.username", "user.fullName"])
      .where("message.messageId = :messageId", { messageId: data.messageId })
      .getOne();

    if (
      existingMessage &&
      existingMessage.messageType !== MessageType.MESSAGE
    ) {
      return existingMessage;
    }

    const query = `
      INSERT INTO message (
        message_id, conversation_id, channel_id, sender_psid, sender_name,
        message, attachments, templates, sent_at, direction, from_internal, internal_user_id, message_type, reply_to, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())
      ON CONFLICT (message_id) 
      DO UPDATE SET
        message = EXCLUDED.message,
        attachments = EXCLUDED.attachments,
        templates = EXCLUDED.templates,
        sent_at = EXCLUDED.sent_at,
        direction = EXCLUDED.direction,
        sender_psid = EXCLUDED.sender_psid,
        sender_name = EXCLUDED.sender_name,
        message_type = EXCLUDED.message_type,
        reply_to = EXCLUDED.reply_to
    `;

    const params = [
      data.messageId,
      data.conversationId,
      data.channelId,
      data.senderPsid,
      data.senderName || null,
      data.message || null,
      data.attachments ? JSON.stringify(data.attachments) : null,
      data.templates ? JSON.stringify(data.templates) : null,
      data.sentAt,
      data.direction,
      data.fromInternal || false,
      data.internalUserId || null,
      data.messageType || MessageType.MESSAGE,
      data.replyTo ? JSON.stringify(data.replyTo) : null,
    ];

    await this.repository.query(query, params);

    return this.repository
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select(["message", "user.id", "user.username", "user.fullName"])
      .where("message.messageId = :messageId", { messageId: data.messageId })
      .getOne();
  }

  async updateDeliveryByMids(mids: string[]): Promise<number> {
    if (!mids.length) {
      return 0;
    }

    const result = await this.repository
      .createQueryBuilder()
      .update(MessageEntity)
      .set({ isSent: true })
      .where("messageId IN (:...mids)", { mids })
      .execute();

    return result.affected || 0;
  }

  async findByMessageIds(messageIds: string[]): Promise<MessageEntity[]> {
    if (!messageIds.length) {
      return [];
    }

    return this.repository.find({
      select: ["messageId", "isSent"],
      where: {
        messageId: In(messageIds),
      },
    });
  }
}
