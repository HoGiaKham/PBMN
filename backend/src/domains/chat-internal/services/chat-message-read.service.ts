import { Injectable } from "@nestjs/common";
import { In } from "typeorm";
import { ChatMessageReceiptRepository } from "../domain/repositories/chat-message-receipt.repository";
import { ChatMessageRepository } from "../domain/repositories/chat-message.repository";

interface MarkMessagesAsReadOptions {
  messageIds?: string[];
  upToMessageId?: string;
}

@Injectable()
export class ChatMessageReadService {
  constructor(
    private readonly chatMessageReceiptRepository: ChatMessageReceiptRepository,
    private readonly chatMessageRepository: ChatMessageRepository,
  ) {}

  async getUnreadCountsByRoomIds(userId: string, roomIds: string[]) {
    if (!roomIds.length) return new Map<string, number>();

    const rows = await this.chatMessageReceiptRepository
      .createQueryBuilder("receipt")
      .innerJoin("receipt.message", "message")
      .select("message.roomId", "roomId")
      .addSelect("COUNT(*)", "total")
      .where("receipt.userId = :userId", { userId })
      .andWhere("receipt.readAt IS NULL")
      .andWhere("message.roomId IN (:...roomIds)", { roomIds })
      .groupBy("message.roomId")
      .getRawMany<{ roomId: string; total: string }>();

    return new Map(rows.map((row) => [row.roomId, Number(row.total)]));
  }

  async markMessagesAsRead(
    roomId: string,
    userId: string,
    opts: MarkMessagesAsReadOptions,
  ) {
    const messageIds = await this.resolveMessageIds(roomId, opts);
    if (!messageIds.length) return 0;

    const now = new Date();
    const result = await this.chatMessageReceiptRepository
      .createQueryBuilder()
      .update()
      .set({ readAt: now })
      .where("user_id = :userId", { userId })
      .andWhere("read_at IS NULL")
      .andWhere("message_id IN (:...messageIds)", { messageIds })
      .execute();

    return result.affected ?? 0;
  }

  private async resolveMessageIds(
    roomId: string,
    opts: MarkMessagesAsReadOptions,
  ) {
    if (opts.messageIds?.length) {
      const validMessages = await this.chatMessageRepository.find({
        select: ["id"],
        where: {
          roomId,
          id: In(opts.messageIds),
        },
      });
      return validMessages.map((msg) => msg.id);
    }

    if (opts.upToMessageId) {
      const target = await this.chatMessageRepository.findOne({
        where: { id: opts.upToMessageId, roomId },
        select: ["createdAt"],
      });
      if (!target) return [];

      const rows = await this.chatMessageRepository
        .createQueryBuilder("message")
        .select("message.id", "id")
        .where("message.roomId = :roomId", { roomId })
        .andWhere("message.createdAt <= :targetCreatedAt", {
          targetCreatedAt: target.createdAt,
        })
        .getRawMany<{ id: string }>();

      return rows.map((row) => row.id);
    }

    return [];
  }
}
