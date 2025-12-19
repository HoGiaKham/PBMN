import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { FindUserByIdUseCase } from "src/domains/users/application/use-cases/find-user-by-id.usecase";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { ChatRoomType } from "../../domain/entities/chat-room-type.enum";
import { ChatParticipantRepository } from "../../domain/repositories/chat-participant.repository";
import { ChatRoomRepository } from "../../domain/repositories/chat-room.repository";
import { AddParticipantsDto } from "../dto/modify-participants.dto";

const unique = <T>(values: T[]) => Array.from(new Set(values));
const difference = (source: string[], subtract: string[]) => {
  const exclude = new Set(subtract);
  return source.filter((value) => !exclude.has(value));
};

/**
 * Use case: Thêm participants vào group conversation
 */
@Injectable()
export class AddParticipantsUseCase {
  constructor(
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatParticipantRepository: ChatParticipantRepository,
    private readonly findUserByIdUseCase: FindUserByIdUseCase,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(
    roomId: string,
    currentUserId: string,
    dto: AddParticipantsDto,
  ): Promise<void> {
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
      throw new ForbiddenException("Only group admins can add participants.");
    }

    const currentUserIds = room.participants.map((p) => p.userId);
    const newUserIds = unique(dto.userIds).filter(
      (id) => !currentUserIds.includes(id),
    );

    if (!newUserIds.length) {
      throw new BadRequestException("No new participants to add.");
    }

    // Validate all users exist and are active
    const users = await Promise.all(
      newUserIds.map((id) => this.findUserByIdUseCase.execute(id)),
    );
    const validUsers = users.filter((u) => u && u.isActive);

    if (validUsers.length !== newUserIds.length) {
      const missing = difference(
        newUserIds,
        validUsers.map((u) => u!.id),
      );
      throw new NotFoundException(
        `Users not found or inactive: ${missing.join(", ")}`,
      );
    }

    await this.chatParticipantRepository.save(
      newUserIds.map((userId) =>
        this.chatParticipantRepository.create({
          roomId,
          userId,
          isAdmin: dto.makeAdmins ?? false,
        }),
      ),
    );

    const payload = {
      roomId,
      userIds: newUserIds,
      makeAdmins: dto.makeAdmins ?? false,
    };

    this.notificationGateway.sendToGroup(
      roomId,
      "chat:group:participants-added",
      payload,
    );
  }
}
