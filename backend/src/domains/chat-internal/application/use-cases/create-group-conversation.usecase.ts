import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { FindUserByIdUseCase } from "src/domains/users/application/use-cases/find-user-by-id.usecase";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { ChatParticipant } from "../../domain/entities/chat-participant.entity";
import { ChatRoomType } from "../../domain/entities/chat-room-type.enum";
import { ChatRoom } from "../../domain/entities/chat-room.entity";
import { ChatParticipantRepository } from "../../domain/repositories/chat-participant.repository";
import { ChatRoomRepository } from "../../domain/repositories/chat-room.repository";
import { CreateGroupConversationDto } from "../dto/create-group-conversation.dto";

const unique = <T>(values: T[]) => Array.from(new Set(values));
const difference = (source: string[], subtract: string[]) => {
  const exclude = new Set(subtract);
  return source.filter((value) => !exclude.has(value));
};

/**
 * Use case: Tạo group conversation
 */
@Injectable()
export class CreateGroupConversationUseCase {
  constructor(
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatParticipantRepository: ChatParticipantRepository,
    private readonly findUserByIdUseCase: FindUserByIdUseCase,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(
    currentUserId: string,
    dto: CreateGroupConversationDto,
  ): Promise<ChatRoom> {
    const targetUserIds = unique([
      ...(dto.joinCurrentUser === false ? [] : [currentUserId]),
      ...dto.memberIds,
    ]);

    if (!targetUserIds.length) {
      throw new BadRequestException("Group must contain at least one member.");
    }

    // Validate all users exist and are active
    const users = await Promise.all(
      targetUserIds.map((id) => this.findUserByIdUseCase.execute(id)),
    );
    const validUsers = users.filter((u) => u && u.isActive);

    if (validUsers.length !== targetUserIds.length) {
      const missing = difference(
        targetUserIds,
        validUsers.map((u) => u!.id),
      );
      throw new NotFoundException(`Users not found: ${missing.join(", ")}`);
    }

    const room = await this.chatRoomRepository.manager.transaction(
      async (manager) => {
        const roomRepo = manager.getRepository(ChatRoom);
        const participantRepo = manager.getRepository(ChatParticipant);

        const createdRoom = roomRepo.create({
          type: ChatRoomType.GROUP,
          name: dto.name,
          description: dto.description ?? null,
          createdById: currentUserId,
        });

        await roomRepo.save(createdRoom);

        const participants = targetUserIds.map((userId) =>
          participantRepo.create({
            roomId: createdRoom.id,
            userId,
            isAdmin: userId === currentUserId,
          }),
        );

        await participantRepo.save(participants);

        return roomRepo.findOne({
          where: { id: createdRoom.id },
          relations: { participants: { user: true } },
        });
      },
    );

    if (!room) throw new Error("Failed to create group conversation.");

    const payload = {
      roomId: room.id,
      type: room.type,
      name: room.name,
      description: room.description,
      participants: room.participants.map((p) => p.userId),
    };

    this.notificationGateway.sendToGroup(
      room.id,
      "chat:group:created",
      payload,
    );
    for (const participant of room.participants) {
      this.notificationGateway.sendToUser(
        participant.userId,
        "chat:group:created",
        payload,
      );
    }

    return room;
  }
}
