import { Injectable } from "@nestjs/common";
import { In } from "typeorm";
import { ChatMessageReceiptRepository } from "../../domain/repositories/chat-message-receipt.repository";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { MarkMessagesReadDto } from "../dto/mark-messages-read.dto";

/**
 * Use case: Đánh dấu messages đã đọc
 */
@Injectable()
export class MarkMessagesAsReadUseCase {
  constructor(
    private readonly chatMessageReceiptRepository: ChatMessageReceiptRepository,
    private readonly chatMessageRepository: ChatMessageRepository,
  ) {}

  async execute(
    roomId: string,
    userId: string,
    dto: MarkMessagesReadDto,
  ): Promise<number> {
    const messageIds = await this.resolveMessageIds(roomId, dto);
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
    dto: MarkMessagesReadDto,
  ): Promise<string[]> {
    if (dto.messageIds?.length) {
      const validMessages = await this.chatMessageRepository.find({
        select: ["id"],
        where: {
          roomId,
          id: In(dto.messageIds),
        },
      });
      return validMessages.map((msg) => msg.id);
    }

    if (dto.upToMessageId) {
      const target = await this.chatMessageRepository.findOne({
        where: { id: dto.upToMessageId, roomId },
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
