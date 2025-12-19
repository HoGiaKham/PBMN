import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ConversationEntity } from "../../domain/entities/conversation.entity";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { IConversationRepository } from "../../domain/repositories/conversation.repository.interface";
import { FindUserByIdUseCase } from "src/domains/users/application/use-cases/find-user-by-id.usecase";
import { IConversationTagPivotRepository } from "src/domains/conversation-tags/domain/repositories/conversation-tag-pivot.repository.interface";
import { ConversationTagPivotRepositoryToken } from "src/shared/tokens/di.tokens";

/**
 * Use case: Đánh dấu conversation đã đọc - reset unreadCount về 0
 */
@Injectable()
export class MarkConversationAsReadUseCase {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    private readonly findUserByIdUseCase: FindUserByIdUseCase,
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly tagPivotRepository: IConversationTagPivotRepository,
  ) {}

  async execute(
    userId: string,
    conversationId: string,
  ): Promise<ConversationEntity> {
    const user = await this.findUserByIdUseCase.execute(userId);

    if (!user) {
      throw new NotFoundException("User not found");
    }

    const conversation = await this.conversationRepository.findOne({
      id: conversationId,
    });

    if (!conversation) {
      throw new NotFoundException("Conversation not found");
    }

    // Reset unreadCount và đánh dấu đã đọc
    conversation.unreadCount = 0;
    conversation.isRead = true;

    // Cập nhật seenBy - nếu user đã có thì update seenAt, chưa có thì thêm mới
    const existingSeenBy = conversation.seenBy || [];
    const existingUserIndex = existingSeenBy.findIndex(
      (item) => item.userId === user.id,
    );

    if (existingUserIndex >= 0) {
      // User đã có trong list, chỉ cập nhật seenAt
      existingSeenBy[existingUserIndex].fullName = user.fullName;
      existingSeenBy[existingUserIndex].seenAt = new Date();
    } else {
      // User chưa có trong list, thêm mới
      existingSeenBy.push({
        userId: user.id,
        userName: user.username,
        fullName: user.fullName,
        seenAt: new Date(),
      });
    }

    conversation.seenBy = existingSeenBy;
    const updatedConversation =
      await this.conversationRepository.save(conversation);

    // Populate tags - dùng repository trực tiếp
    const pivots =
      await this.tagPivotRepository.findByConversationId(conversationId);
    const tags = pivots.map((pivot) => pivot.tag);
    (updatedConversation as any).tags = tags;

    return updatedConversation;
  }
}
