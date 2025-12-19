import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Logger } from "@nestjs/common";
import { ChatRoomRepository } from "../../domain/repositories/chat-room.repository";
import { ChatParticipantRepository } from "../../domain/repositories/chat-participant.repository";
import { ChatRoomType } from "../../domain/entities/chat-room-type.enum";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

/**
 * Use case: Xóa group conversation (soft delete)
 */
@Injectable()
export class DeleteGroupConversationUseCase {
  private readonly logger = new Logger(DeleteGroupConversationUseCase.name);

  constructor(
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatParticipantRepository: ChatParticipantRepository,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(roomId: string, currentUserId: string): Promise<void> {
    const room = await this.chatRoomRepository.findOne({
      where: { id: roomId, type: ChatRoomType.GROUP },
      relations: { participants: true },
    });

    if (!room) throw new NotFoundException("Group conversation not found.");

    const isAdmin = room.participants.some(
      (participant) =>
        participant.userId === currentUserId && participant.isAdmin,
    );

    if (!isAdmin) {
      throw new ForbiddenException(
        "Only group admins can delete this conversation.",
      );
    }

    await this.chatRoomRepository.softRemoveRoom(roomId);

    this.notificationGateway.sendToGroup(roomId, "chat:group:deleted", {
      roomId,
    });
    this.logger.debug(
      `Group conversation ${roomId} soft deleted by user ${currentUserId}`,
    );
  }
}
