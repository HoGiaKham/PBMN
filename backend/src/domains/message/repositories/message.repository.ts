import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";

import { BaseRepository } from "src/common/base/base.repository";
import { MessageEntity } from "src/domains/facebook-domain/facebook-messages/entities/message.entity";
import { MessageType } from "src/shared/enums/message.enums";
import { IMessageRepository } from "./message.repository.interface";

@Injectable()
export class MessageRepository
  extends BaseRepository<MessageEntity>
  implements IMessageRepository
{
  constructor(
    @InjectRepository(MessageEntity)
    protected readonly repository: Repository<MessageEntity>,
  ) {
    super(repository);
  }

  async findPaginatedByConversation(
    conversationId: number,
    limit = 50,
    cursor?: Date,
  ): Promise<{ messages: MessageEntity[]; hasMore: boolean }> {
    const qb = this.repository
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select(["message", "user.id", "user.username", "user.fullName"])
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
        messageId, conversationId, channelId, senderPsid, senderName,
        message, attachments, templates, sentAt, direction, fromInternal, internalUserId, messageType, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        message = VALUES(message),
        attachments = VALUES(attachments),
        templates = VALUES(templates),
        sentAt = VALUES(sentAt),
        direction = VALUES(direction),
        senderPsid = VALUES(senderPsid),
        senderName = VALUES(senderName),
        messageType = VALUES(messageType)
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

