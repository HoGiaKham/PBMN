import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { Repository } from "typeorm";
import { GetConversationByIdUseCase } from "./get-conversation-by-id.usecase";

/**
 * Use case: Create or update conversation with proper type and direction
 */
@Injectable()
export class CreateOrUpdateConversationUseCase {
  private readonly logger = new Logger(CreateOrUpdateConversationUseCase.name);

  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
    private readonly getConversationByIdUseCase: GetConversationByIdUseCase,
  ) {}

  async execute(data: {
    conversationId: string;
    psid: string;
    userName?: string;
    snippet?: string;
    unreadCount?: number;
    lastMessageAt?: Date;
    channelId: string;
    conversationType?: "inbox" | "comment";
    direction?: "inbound" | "outbound";
  }): Promise<ConversationEntity> {
    // Build where condition: channelId là bắt buộc, và (conversationId hoặc psid)
    // Phải có ít nhất một trong hai: conversationId hoặc psid
    if (!data.conversationId && !data.psid) {
      throw new Error("Either conversationId or psid must be provided");
    }

    // Tìm conversation theo channelId + psid (ưu tiên psid vì nó chính xác hơn)
    let existing: ConversationEntity | null = null;

    if (data.psid) {
      // Tìm theo psid + channelId (chính xác nhất)
      existing = await this.conversationRepo.findOne({
        where: {
          channelId: data.channelId,
          psid: data.psid,
          conversationType: data.conversationType || "inbox",
        },
      });
    }

    // Nếu không tìm thấy theo psid và có conversationId, thử tìm theo conversationId
    if (!existing && data.conversationId) {
      existing = await this.conversationRepo.findOne({
        where: {
          channelId: data.channelId,
          conversationId: data.conversationId,
        },
      });
    }

    if (existing) {
      await this.conversationRepo.update(
        { id: existing.id },
        {
          snippet: data.snippet,
          conversationId: data.conversationId ?? existing.conversationId,
          unreadCount: data.unreadCount ?? 0,
          lastMessageAt:
            data.lastMessageAt &&
            existing.lastMessageAt &&
            existing.lastMessageAt < data.lastMessageAt
              ? data.lastMessageAt
              : existing.lastMessageAt,
          userName: data.userName,
          direction: data.direction,
          isRead: (data.unreadCount ?? 0) > 0 ? false : true,
        },
      );
      const result = await this.getConversationByIdUseCase.execute(existing.id);
      if (!result) throw new Error("Failed to retrieve updated conversation");
      return result;
    } else {
      try {
        const insertResult = await this.conversationRepo.insert({
          conversationId: data.conversationId,
          psid: data.psid,
          userName: data.userName,
          snippet: data.snippet,
          unreadCount: data.unreadCount ?? 0,
          isRead: (data.unreadCount ?? 0) > 0 ? false : true,
          lastMessageAt: data.lastMessageAt,
          channelId: data.channelId,
          conversationType: data.conversationType || "inbox",
          direction: data.direction || "inbound",
        });

        const result = await this.getConversationByIdUseCase.execute(
          insertResult.identifiers[0].id,
        );
        if (!result) throw new Error("Failed to retrieve created conversation");
        return result;
      } catch (error: any) {
        // Xử lý duplicate key error: nếu là unique constraint violation cho (conversationId, channelId)
        const isDuplicateKeyError =
          error.code === "23505" &&
          (error.message?.includes(
            'violates unique constraint "UQ_conversation_conversation_id_channel"',
          ) ||
            error.message?.includes(
              "duplicate key value violates unique constraint",
            ));

        if (isDuplicateKeyError) {
          // Nếu là duplicate key error, query lại conversation đã tồn tại
          this.logger.warn(
            `Duplicate key detected for conversationId=${data.conversationId}, channelId=${data.channelId}. Querying existing conversation.`,
          );

          // Query lại conversation theo conversationId và channelId
          const existingConversation = await this.conversationRepo.findOne({
            where: {
              conversationId: data.conversationId,
              channelId: data.channelId,
            },
          });

          if (existingConversation) {
            // Cập nhật conversation với dữ liệu mới
            await this.conversationRepo.update(
              { id: existingConversation.id },
              {
                snippet: data.snippet,
                unreadCount: data.unreadCount ?? 0,
                lastMessageAt:
                  data.lastMessageAt &&
                  existingConversation.lastMessageAt &&
                  existingConversation.lastMessageAt < data.lastMessageAt
                    ? data.lastMessageAt
                    : existingConversation.lastMessageAt,
                userName: data.userName,
                direction: data.direction,
                isRead: (data.unreadCount ?? 0) > 0 ? false : true,
              },
            );
            const result = await this.getConversationByIdUseCase.execute(
              existingConversation.id,
            );
            if (!result)
              throw new Error("Failed to retrieve updated conversation");
            return result;
          } else {
            // Nếu không tìm thấy conversation sau khi duplicate key error, throw exception
            throw new Error(
              `Duplicate key error but conversation not found: conversationId=${data.conversationId}, channelId=${data.channelId}`,
            );
          }
        } else {
          // Nếu không phải duplicate key error, throw exception như bình thường
          throw error;
        }
      }
    }
  }
}
