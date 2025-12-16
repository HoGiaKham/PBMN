import { Inject, Injectable } from "@nestjs/common";

import { MessageEntity } from "./domain/entities/message.entity";
import { IMessageRepository } from "./domain/repositories/message.repository.interface";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class MessageService {
  constructor(
    @Inject(MessageRepositoryToken)
    private readonly messageRepository: IMessageRepository,
  ) {}

  getMessagesByConversationPaginated(
    conversationId: string,
    limit?: number,
    cursor?: Date,
  ): Promise<{ messages: MessageEntity[]; hasMore: boolean }> {
    return this.messageRepository.findPaginatedByConversation(
      conversationId,
      limit,
      cursor,
    );
  }

  getByMessageId(messageId: string): Promise<MessageEntity | null> {
    return this.messageRepository.findByMessageId(messageId);
  }

  getById(id: string): Promise<MessageEntity | null> {
    return this.messageRepository.findById(id);
  }

  createMessage(data: Partial<MessageEntity>): Promise<MessageEntity | null> {
    return this.messageRepository.upsertMessage(data);
  }

  deleteMessage(id: string): Promise<boolean> {
    return this.messageRepository.delete(id);
  }

  updateDelivery(mids: string[]): Promise<number> {
    return this.messageRepository.updateDeliveryByMids(mids);
  }

  async findIncompleteMids(mids: string[]): Promise<string[]> {
    if (!mids.length) {
      return [];
    }

    const messages = await this.messageRepository.findByMessageIds(mids);

    const completedMessageIds = new Set(
      messages.filter((msg) => msg.isSent).map((msg) => msg.messageId),
    );

    return mids.filter((mid) => !completedMessageIds.has(mid));
  }
}
