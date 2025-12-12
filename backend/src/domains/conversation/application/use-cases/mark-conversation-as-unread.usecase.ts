import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { ConversationEntity } from "../../domain/entities/conversation.entity";
import { IConversationRepository } from "../../domain/repositories/conversation.repository.interface";

@Injectable()
export class MarkConversationAsUnreadUseCase {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
  ) {}

  /**
   * Execute use case: Đánh dấu conversation chưa đọc (set isRead = false)
   */
  async execute(conversationId: string): Promise<ConversationEntity> {
    const conversation =
      await this.conversationRepository.findById(conversationId);

    if (!conversation) {
      throw new NotFoundException(
        `Conversation with id ${conversationId} not found`,
      );
    }

    // Đánh dấu conversation chưa đọc
    await this.conversationRepository.update(conversationId, {
      isRead: false,
      unreadCount: conversation.unreadCount + 1,
    });

    // Lấy lại conversation đã cập nhật
    const updatedConversation =
      await this.conversationRepository.findById(conversationId);

    if (!updatedConversation) {
      throw new NotFoundException(
        `Conversation with id ${conversationId} not found after update`,
      );
    }

    return updatedConversation;
  }
}
