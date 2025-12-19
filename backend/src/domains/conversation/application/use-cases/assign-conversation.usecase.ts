import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ConversationEntity } from "../../domain/entities/conversation.entity";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { IConversationRepository } from "../../domain/repositories/conversation.repository.interface";
import { FindUserByIdUseCase } from "src/domains/users/application/use-cases/find-user-by-id.usecase";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

/**
 * Use case: Gán conversation cho user
 */
@Injectable()
export class AssignConversationUseCase {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    private readonly findUserByIdUseCase: FindUserByIdUseCase,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(
    conversationId: string,
    assignedUserId: string,
    assignedByUserId: string,
  ): Promise<ConversationEntity> {
    const conversation =
      await this.conversationRepository.findByIdWithRelations(conversationId);
    if (!conversation) {
      throw new NotFoundException("Conversation", conversationId);
    }

    // Validate assigned user exists
    const assignedUser = await this.findUserByIdUseCase.execute(assignedUserId);
    if (!assignedUser) {
      throw new NotFoundException("User", assignedUserId);
    }

    // Validate assignedBy user exists
    const assignedByUser =
      await this.findUserByIdUseCase.execute(assignedByUserId);
    if (!assignedByUser) {
      throw new NotFoundException("User", assignedByUserId);
    }

    // Update assignment info
    conversation.assignedUserId = assignedUserId;
    conversation.assignedByUserId = assignedByUserId;
    const updated = await this.conversationRepository.save(conversation);

    // Emit socket event đến room của channel
    const roomId = `channel:${conversation.channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${conversation.channelId}:changes`,
      {
        changes: [
          {
            type: "user",
            verb: "assign",
            conversationId: conversationId,
            user: {
              id: assignedUserId,
              fullName: assignedUser.fullName,
            },
            assignedByUserId: assignedByUserId,
          },
        ],
      } as any,
    );

    return updated;
  }
}
