import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from "@nestjs/common";
import { ChatParticipantRepository } from "../../domain/repositories/chat-participant.repository";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { SendMessageDto } from "../dto/send-message.dto";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { ChatRoomRepository } from "../../domain/repositories/chat-room.repository";
import { ChatMessageReceiptRepository } from "../../domain/repositories/chat-message-receipt.repository";
import { ChatParticipant } from "../../domain/entities/chat-participant.entity";

/**
 * Use case: Gửi message trong conversation
 */
@Injectable()
export class SendMessageUseCase {
  constructor(
    private readonly chatParticipantRepository: ChatParticipantRepository,
    private readonly chatMessageRepository: ChatMessageRepository,
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatMessageReceiptRepository: ChatMessageReceiptRepository,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(roomId: string, currentUserId: string, dto: SendMessageDto) {
    const participant = await this.chatParticipantRepository.findOne({
      where: { roomId, userId: currentUserId },
    });

    if (!participant) {
      throw new ForbiddenException(
        "You are not a participant of this conversation.",
      );
    }

    const senderId = dto.overrideSenderId ?? currentUserId;

    if (senderId !== currentUserId && !participant.isAdmin) {
      throw new ForbiddenException(
        "Only group admins can send on behalf of other members.",
      );
    }

    if (senderId !== currentUserId) {
      const senderExists = await this.chatParticipantRepository.findOne({
        where: { roomId, userId: senderId },
      });
      if (!senderExists) {
        throw new BadRequestException(
          "Override sender must be a participant in the conversation.",
        );
      }
    }

    const message = this.chatMessageRepository.create({
      roomId,
      content: dto.content,
      messageType: dto.messageType ?? "TEXT",
      metadata: dto.metadata ?? null,
      senderId,
    });

    await this.chatMessageRepository.save(message);
    await this.chatRoomRepository.updateLastMessageAt(
      roomId,
      message.createdAt,
    );

    const participants = await this.chatParticipantRepository.find({
      where: { roomId },
      relations: { user: true },
    });

    if (participants.length) {
      await this.chatMessageReceiptRepository
        .createQueryBuilder()
        .insert()
        .values(
          participants.map((participant: ChatParticipant) => ({
            messageId: message.id,
            userId: participant.userId,
            readAt: participant.userId === senderId ? message.createdAt : null,
          })),
        )
        .orIgnore()
        .execute();
    }

    const senderParticipant = participants.find((p) => p.userId === senderId);
    const readBy = participants
      .filter((participant) => participant.userId === senderId)
      .map((participant) => ({
        userId: participant.userId,
        fullName: participant.user?.fullName ?? null,
        username: participant.user?.username ?? "",
        readAt: message.createdAt,
      }));
    const unreadBy = participants
      .filter((participant) => participant.userId !== senderId)
      .map((participant) => ({
        userId: participant.userId,
        fullName: participant.user?.fullName ?? null,
        username: participant.user?.username ?? "",
      }));

    const enrichedMessage = {
      ...message,
      sender: senderParticipant?.user
        ? {
            id: senderParticipant.user.id,
            fullName: senderParticipant.user.fullName,
            username: senderParticipant.user.username,
          }
        : undefined,
      readBy,
      unreadBy,
    };

    const payload = {
      roomId,
      message: enrichedMessage,
    };

    this.notificationGateway.sendToGroup(
      roomId,
      "chat:message:created",
      payload,
    );
    return enrichedMessage;
  }
}
