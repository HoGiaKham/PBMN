import { IBaseRepository } from "src/common/base/base.repository.interface";
import { MessageEntity } from "src/domains/facebook-domain/facebook-messages/entities/message.entity";

export interface IMessageRepository extends IBaseRepository<MessageEntity> {
  findPaginatedByConversation(
    conversationId: number,
    limit?: number,
    cursor?: Date,
  ): Promise<{ messages: MessageEntity[]; hasMore: boolean }>;

  findByMessageId(messageId: string): Promise<MessageEntity | null>;

  upsertMessage(data: Partial<MessageEntity>): Promise<MessageEntity | null>;

  updateDeliveryByMids(mids: string[]): Promise<number>;

  findByMessageIds(messageIds: string[]): Promise<MessageEntity[]>;
}

export const MessageRepositoryToken = Symbol("IMessageRepository");

