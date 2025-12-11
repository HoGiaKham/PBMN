import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { ConversationEntity } from "../../entities/conversation.entity";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { IConversationRepository } from "../../repositories/conversation.repository.interface";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

/**
 * Use case: Bỏ gán conversation (unassign)
 */
@Injectable()
export class UnassignConversationUseCase {
  constructor(
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(conversationId: string): Promise<ConversationEntity> {
    const conversation = await this.conversationRepository.findByIdWithRelations(
      conversationId,
    );
    if (!conversation) {
      throw new NotFoundException("Conversation", conversationId);
    }

    // Lưu channelId trước khi update để emit event
    const channelId = conversation.channelId;

    // Remove all assignment info
    await this.conversationRepository.unassign(conversationId);
    
    const updated = await this.conversationRepository.findByIdWithRelations(
      conversationId,
    );
    if (!updated) {
      throw new NotFoundException("Conversation", conversationId);
    }

    // Emit socket event đến room của channel
    const roomId = `channel:${channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:changes`,
      {
        changes: [
          {
            type: "user",
            verb: "unassign",
            conversationId: conversationId,
          },
        ],
      } as any,
    );

    return updated;
  }
}

