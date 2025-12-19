import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ChatRoomRepository } from "../../domain/repositories/chat-room.repository";
import { ChatParticipantRepository } from "../../domain/repositories/chat-participant.repository";
import { ChatRoom } from "../../domain/entities/chat-room.entity";
import { ChatParticipant } from "../../domain/entities/chat-participant.entity";
import { ChatRoomType } from "../../domain/entities/chat-room-type.enum";
import { CreateDirectConversationDto } from "src/domains/chat-internal/application/dto/create-direct-conversation.dto";
import { FindUserByIdUseCase } from "src/domains/users/application/use-cases/find-user-by-id.usecase";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

/**
 * Use case: Tạo direct conversation giữa 2 users
 */
@Injectable()
export class CreateDirectConversationUseCase {
  constructor(
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatParticipantRepository: ChatParticipantRepository,
    private readonly findUserByIdUseCase: FindUserByIdUseCase,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(
    currentUserId: string,
    dto: CreateDirectConversationDto,
  ): Promise<ChatRoom> {
    if (dto.recipientId === currentUserId) {
      throw new BadRequestException(
        "Cannot start a direct conversation with yourself.",
      );
    }

    const recipient = await this.findUserByIdUseCase.execute(dto.recipientId);

    if (!recipient || !recipient.isActive) {
      throw new NotFoundException("Recipient not found or inactive.");
    }

    const existing = await this.chatRoomRepository.findDirectRoomBetweenUsers(
      currentUserId,
      dto.recipientId,
    );

    if (existing) {
      return existing;
    }

    const room = await this.chatRoomRepository.manager.transaction(
      async (manager) => {
        const roomRepo = manager.getRepository(ChatRoom);
        const participantRepo = manager.getRepository(ChatParticipant);

        const createdRoom = roomRepo.create({
          type: ChatRoomType.DIRECT,
          createdById: currentUserId,
          name: null,
          description: null,
        });

        await roomRepo.save(createdRoom);

        const participants = [currentUserId, dto.recipientId].map((userId) =>
          participantRepo.create({
            roomId: createdRoom.id,
            userId,
            isAdmin: false,
          }),
        );

        await participantRepo.save(participants);

        return roomRepo.findOne({
          where: { id: createdRoom.id },
          relations: { participants: { user: true } },
        });
      },
    );

    if (!room) throw new Error("Failed to create direct conversation.");

    const payload = {
      roomId: room.id,
      type: room.type,
      participants: room.participants.map((p) => p.userId),
    };

    for (const participant of room.participants) {
      this.notificationGateway.sendToUser(
        participant.userId,
        "chat:room:created",
        payload,
      );
    }

    return room;
  }
}
