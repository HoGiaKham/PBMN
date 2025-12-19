import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ChatRoomRepository } from "../../domain/repositories/chat-room.repository";
import { ChatParticipantRepository } from "../../domain/repositories/chat-participant.repository";
import { ChatRoomType } from "../../domain/entities/chat-room-type.enum";
import { UpdateGroupConversationDto } from "../dto/update-group-conversation.dto";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

/**
 * Use case: Cập nhật thông tin group conversation
 */
@Injectable()
export class UpdateGroupConversationUseCase {
  constructor(
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatParticipantRepository: ChatParticipantRepository,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(
    roomId: string,
    currentUserId: string,
    dto: UpdateGroupConversationDto,
  ) {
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
        "Only group admins can update this conversation.",
      );
    }

    await this.chatRoomRepository.update(
      { id: roomId },
      {
        name: dto.name ?? room.name,
        description: dto.description ?? room.description,
      },
    );

    const updated = await this.chatRoomRepository.findOne({
      where: { id: roomId },
      relations: { participants: { user: true } },
    });

    if (updated) {
      const payload = {
        roomId: updated.id,
        name: updated.name,
        description: updated.description,
      };
      this.notificationGateway.sendToGroup(
        roomId,
        "chat:group:updated",
        payload,
      );
    }

    return updated;
  }
}
