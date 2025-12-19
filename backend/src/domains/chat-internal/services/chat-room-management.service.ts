import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { In } from "typeorm";
import { ChatRoomRepository } from "../repositories/chat-room.repository";
import { ChatParticipantRepository } from "../repositories/chat-participant.repository";
import { ChatRoom } from "../entities/chat-room.entity";
import { ChatParticipant } from "../entities/chat-participant.entity";
import { ChatRoomType } from "../entities/chat-room-type.enum";
import { CreateDirectConversationDto } from "../dto/create-direct-conversation.dto";
import { CreateGroupConversationDto } from "../dto/create-group-conversation.dto";
import { UpdateGroupConversationDto } from "../dto/update-group-conversation.dto";
import {
  AddParticipantsDto,
  RemoveParticipantsDto,
} from "../dto/modify-participants.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { User } from "src/domains/users/domain/entities/user.entity";
import { Repository } from "typeorm";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

const unique = <T>(values: T[]) => Array.from(new Set(values));
const difference = (source: string[], subtract: string[]) => {
  const exclude = new Set(subtract);
  return source.filter((value) => !exclude.has(value));
};

@Injectable()
export class ChatRoomManagementService {
  private readonly logger = new Logger(ChatRoomManagementService.name);

  constructor(
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatParticipantRepository: ChatParticipantRepository,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async createDirectConversation(
    currentUserId: string,
    dto: CreateDirectConversationDto,
  ) {
    if (dto.recipientId === currentUserId) {
      throw new BadRequestException(
        "Cannot start a direct conversation with yourself.",
      );
    }

    const recipient = await this.userRepository.findOne({
      where: { id: dto.recipientId, isActive: true },
      select: ["id", "fullName", "username"],
    });

    if (!recipient) {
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

  async createGroupConversation(
    currentUserId: string,
    dto: CreateGroupConversationDto,
  ) {
    const targetUserIds = unique([
      ...(dto.joinCurrentUser === false ? [] : [currentUserId]),
      ...dto.memberIds,
    ]);

    if (!targetUserIds.length) {
      throw new BadRequestException("Group must contain at least one member.");
    }

    const users = await this.userRepository.find({
      where: { id: In(targetUserIds) },
      select: ["id", "fullName", "username"],
    });

    if (users.length !== targetUserIds.length) {
      const missing = difference(
        targetUserIds,
        users.map((u) => u.id),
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

  async updateGroupConversation(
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

  async deleteGroupConversation(roomId: string, currentUserId: string) {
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

  async addParticipants(
    roomId: string,
    currentUserId: string,
    dto: AddParticipantsDto,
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
      throw new ForbiddenException("Only group admins can add participants.");
    }

    const currentUserIds = room.participants.map((p) => p.userId);
    const newUserIds = unique(dto.userIds).filter(
      (id) => !currentUserIds.includes(id),
    );

    if (!newUserIds.length) {
      throw new BadRequestException("No new participants to add.");
    }

    const users = await this.userRepository.find({
      where: { id: In(newUserIds), isActive: true },
      select: ["id"],
    });

    if (users.length !== newUserIds.length) {
      const missing = difference(
        newUserIds,
        users.map((u) => u.id),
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

  async removeParticipants(
    roomId: string,
    currentUserId: string,
    dto: RemoveParticipantsDto,
  ) {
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
