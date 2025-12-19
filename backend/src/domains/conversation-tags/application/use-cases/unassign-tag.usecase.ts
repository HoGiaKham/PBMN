import { Inject, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  IConversationTagPivotRepository,
  ConversationTagPivotRepositoryToken,
} from "../../domain/repositories/conversation-tag-pivot.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

/**
 * Use case: Gỡ tag khỏi conversation
 */
@Injectable()
export class UnassignTagUseCase {
  constructor(
    @Inject(ConversationTagPivotRepositoryToken)
    private readonly pivotRepository: IConversationTagPivotRepository,
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(conversationId: string, tagId: string): Promise<void> {
    // Lấy conversation để biết channelId (trước khi xóa)
    const conversation = await this.conversationRepo.findOne({
      where: { id: conversationId },
    });
    if (!conversation) {
      throw new ResourceNotFoundException("Conversation", conversationId);
    }

    const deleted = await this.pivotRepository.deleteByConversationIdAndTagId(
      conversationId,
      tagId,
    );
    if (!deleted) {
      throw new ResourceNotFoundException("Tag assignment không tồn tại");
    }

    // Emit socket event đến room của channel
    const roomId = `channel:${conversation.channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${conversation.channelId}:changes`,
      {
        changes: [
          {
            type: "tag",
            verb: "remove",
            conversationId: conversationId,
            tagId: tagId,
          },
        ],
      } as any,
    );
  }
}
