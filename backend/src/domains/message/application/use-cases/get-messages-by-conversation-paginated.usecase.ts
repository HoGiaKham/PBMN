import { Injectable } from "@nestjs/common";
import { Inject } from "@nestjs/common";
import { MessageRepositoryToken } from "src/shared/tokens/di.tokens";
import { IMessageRepository } from "../../domain/repositories/message.repository.interface";
import { MessageEntity } from "../../domain/entities/message.entity";

/**
 * Use case: Lấy messages theo conversation với pagination
 */
@Injectable()
export class GetMessagesByConversationPaginatedUseCase {
  constructor(
    @Inject(MessageRepositoryToken)
    private readonly messageRepository: IMessageRepository,
  ) {}

  async execute(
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
}

