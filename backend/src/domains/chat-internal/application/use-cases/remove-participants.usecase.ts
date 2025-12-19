import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { In } from "typeorm";
import { ChatRoomRepository } from "../../domain/repositories/chat-room.repository";
import { ChatParticipantRepository } from "../../domain/repositories/chat-participant.repository";
import { ChatRoomType } from "../../domain/entities/chat-room-type.enum";
import { RemoveParticipantsDto } from "../dto/modify-participants.dto";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

const unique = <T>(values: T[]) => Array.from(new Set(values));

/**
 * Use case: Xóa participants khỏi group conversation
 */
@Injectable()
export class RemoveParticipantsUseCase {
  constructor(
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatParticipantRepository: ChatParticipantRepository,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(
    roomId: string,
    currentUserId: string,
    dto: RemoveParticipantsDto,
  ): Promise<void> {
    const room = await this.chatRoomRepository.findOne({
      where: { id: roomId, type: ChatRoomType.GROUP },
      relations: { participants: true },
    });
    if (!room) throw new NotFoundException("Group conversation not found.");

    const requester = room.participants.find((p) => p.userId === currentUserId);
    if (!requester || !requester.isAdmin) {
      throw new ForbiddenException(
        "Only group admins can remove participants.",
      );
    }

    const targetIds = unique(dto.userIds);
    const existingTargets = room.participants
      .filter((participant) => targetIds.includes(participant.userId))
      .map((participant) => participant.userId);

    if (!existingTargets.length) {
      throw new BadRequestException(
        "Participants are not part of this conversation.",
      );
    }

    const adminsRemaining = room.participants.filter(
      (participant) =>
        participant.isAdmin && !existingTargets.includes(participant.userId),
    );

    if (!adminsRemaining.length) {
      throw new BadRequestException("Cannot remove all admins from the group.");
    }

    await this.chatParticipantRepository.delete({
      roomId,
      userId: In(existingTargets),
    });

    const payload = { roomId, userIds: existingTargets };
    this.notificationGateway.sendToGroup(
      roomId,
      "chat:group:participants-removed",
      payload,
    );
  }
}
