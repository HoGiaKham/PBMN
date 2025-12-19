import { Injectable } from "@nestjs/common";
import { ChatRoomRepository } from "../../domain/repositories/chat-room.repository";
import { ChatMessageRepository } from "../../domain/repositories/chat-message.repository";
import { ListConversationsQueryDto } from "../dto/list-conversations-query.dto";
import {
  ConversationListItem,
  ConversationListResponse,
} from "../../types/conversation.types";
import { ChatMessageReadService } from "../../services/chat-message-read.service";
import { ChatMessageReceiptRepository } from "../../domain/repositories/chat-message-receipt.repository";

/**
 * Use case: Lấy danh sách conversations của user
 */
@Injectable()
export class ListConversationsUseCase {
  constructor(
    private readonly chatRoomRepository: ChatRoomRepository,
    private readonly chatMessageRepository: ChatMessageRepository,
    private readonly chatMessageReadService: ChatMessageReadService,
    private readonly chatMessageReceiptRepository: ChatMessageReceiptRepository,
  ) {}

  async execute(
    currentUserId: string,
    dto: ListConversationsQueryDto,
  ): Promise<ConversationListResponse> {
    const page = dto.page ?? 1;
    const limit = dto.limit ?? 25;
    const skip = (page - 1) * limit;

    const rooms = await this.chatRoomRepository.findRoomsForUser(
      currentUserId,
      {
        keyword: dto.keyword,
        skip,
        take: limit,
      },
    );

    const roomIds = rooms.map((room) => room.id);
    const latestMessages =
      await this.chatMessageRepository.findLatestMessagesByRoomIds(roomIds);
    const messageMap = new Map(latestMessages.map((msg) => [msg.roomId, msg]));
    const latestMessageIds = latestMessages.map((message) => message.id);
    const latestReceipts = latestMessageIds.length
      ? await this.chatMessageReceiptRepository
          .createQueryBuilder("receipt")
          .leftJoinAndSelect("receipt.user", "user")
          .where("receipt.messageId IN (:...messageIds)", {
            messageIds: latestMessageIds,
          })
          .getMany()
      : [];
    const receiptsMap = new Map<string, typeof latestReceipts>();
    for (const receipt of latestReceipts) {
      if (!receiptsMap.has(receipt.messageId)) {
        receiptsMap.set(receipt.messageId, []);
      }
      receiptsMap.get(receipt.messageId)!.push(receipt);
    }

    const unreadMap =
      await this.chatMessageReadService.getUnreadCountsByRoomIds(
        currentUserId,
        roomIds,
      );

    const items: ConversationListItem[] = rooms.map((room) => {
      const lastMessage = messageMap.get(room.id);
      const messageReceipts = lastMessage
        ? (receiptsMap.get(lastMessage.id) ?? [])
        : [];
      return {
        room,
        unreadCount: unreadMap.get(room.id) ?? 0,
        lastMessage: lastMessage
          ? {
              id: lastMessage.id,
              content: lastMessage.content,
              messageType: lastMessage.messageType,
              createdAt: lastMessage.createdAt,
              senderId: lastMessage.senderId,
              sender: lastMessage.sender
                ? {
                    id: lastMessage.sender.id,
                    fullName: lastMessage.sender.fullName,
                    username: lastMessage.sender.username,
                  }
                : undefined,
              readBy: messageReceipts
                .filter((receipt) => receipt.readAt)
                .map((receipt) => ({
                  userId: receipt.userId,
                  readAt: receipt.readAt ?? undefined,
                  fullName: receipt.user?.fullName ?? null,
                  username: receipt.user?.username ?? "",
                })),
              unreadBy: messageReceipts
                .filter((receipt) => !receipt.readAt)
                .map((receipt) => ({
                  userId: receipt.userId,
                  fullName: receipt.user?.fullName ?? null,
                  username: receipt.user?.username ?? "",
                })),
            }
          : undefined,
      };
    });

    return {
      page,
      limit,
      count: items.length,
      items,
    };
  }
}
