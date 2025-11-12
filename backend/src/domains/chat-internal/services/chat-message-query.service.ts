import { Injectable } from "@nestjs/common";
import { ChatMessageRepository } from "../repositories/chat-message.repository";
import { ChatMessageReceiptRepository } from "../repositories/chat-message-receipt.repository";
import { ChatMessage } from "../entities/chat-message.entity";

interface QueryRoomMessagesOptions {
  limit?: number;
  beforeId?: string;
}

@Injectable()
export class ChatMessageQueryService {
  constructor(
    private readonly chatMessageRepository: ChatMessageRepository,
    private readonly chatMessageReceiptRepository: ChatMessageReceiptRepository,
  ) {}

  async getMessagesWithReadState(
    roomId: string,
    options: QueryRoomMessagesOptions = {},
  ) {
    const limit = Math.min(Math.max(options.limit ?? 50, 1), 200);

    let beforeCreatedAt: Date | undefined;
    if (options.beforeId) {
      const target = await this.chatMessageRepository.findOne({
        where: { id: options.beforeId, roomId },
        select: ["createdAt"],
      });
      if (target) {
        beforeCreatedAt = target.createdAt;
      }
    }

    const messagesQb = this.chatMessageRepository
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.sender", "sender")
      .where("message.roomId = :roomId", { roomId })
      .orderBy("message.createdAt", "DESC")
      .take(limit);

    if (beforeCreatedAt) {
      messagesQb.andWhere("message.createdAt < :beforeCreatedAt", {
        beforeCreatedAt,
      });
    }

    const messages = await messagesQb.getMany();
    const messageIds = messages.map((m) => m.id);
    if (!messageIds.length) {
      return [];
    }

    const receipts = await this.chatMessageReceiptRepository
      .createQueryBuilder("receipt")
      .leftJoinAndSelect("receipt.user", "user")
      .where("receipt.messageId IN (:...messageIds)", { messageIds })
      .getMany();

    const groupedReceipts = new Map<string, typeof receipts>();
    for (const receipt of receipts) {
      if (!groupedReceipts.has(receipt.messageId)) {
        groupedReceipts.set(receipt.messageId, []);
      }
      groupedReceipts.get(receipt.messageId)!.push(receipt);
    }

    return messages
      .map((message) => {
        const messageReceipts = groupedReceipts.get(message.id) ?? [];
        const readBy = messageReceipts
          .filter((receipt) => receipt.readAt)
          .map((receipt) => ({
            userId: receipt.userId,
            readAt: receipt.readAt!,
            fullName: receipt.user?.fullName ?? null,
            username: receipt.user?.username ?? "",
          }));
        const unreadBy = messageReceipts
          .filter((receipt) => !receipt.readAt)
          .map((receipt) => ({
            userId: receipt.userId,
            fullName: receipt.user?.fullName ?? null,
            username: receipt.user?.username ?? "",
          }));

        return {
          id: message.id,
          roomId: message.roomId,
          senderId: message.senderId,
          content: message.content,
          messageType: message.messageType,
          metadata: message.metadata,
          createdAt: message.createdAt,
          updatedAt: message.updatedAt,
          sender: message.sender
            ? {
                id: message.sender.id,
                fullName: message.sender.fullName,
                username: message.sender.username,
              }
            : undefined,
          readBy,
          unreadBy,
        };
      })
      .reverse();
  }
}
