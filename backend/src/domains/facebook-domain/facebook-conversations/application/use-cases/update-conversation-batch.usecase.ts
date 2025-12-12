import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
  ensurePhoneNumberVariants,
  PhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { Repository } from "typeorm";
import { GetConversationByIdUseCase } from "./get-conversation-by-id.usecase";

/**
 * Use case: Batch update conversation with multiple fields in a single query
 * Optimized for performance - updates all fields at once
 */
@Injectable()
export class UpdateConversationBatchUseCase {
  private readonly logger = new Logger(UpdateConversationBatchUseCase.name);

  constructor(
    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
    private readonly getConversationByIdUseCase: GetConversationByIdUseCase,
  ) {}

  async execute(
    conversationId: string,
    updateData: {
      conversationId?: string;
      userName?: string;
      snippet?: string;
      lastMessageAt?: Date;
      direction?: "inbound" | "outbound";
      phoneNumbers?: PhoneNumberVariants;
      referral?: {
        source?: string;
        adId?: string;
        postId?: string;
      }[];
      lastInboundMessageAt?: Date;
      unreadCount?: number;
      isRead?: boolean;
      isEcho?: boolean;
    },
  ): Promise<ConversationEntity> {
    // Prepare update object with only provided fields
    const updateFields: any = {};

    if (updateData.snippet !== undefined)
      updateFields.snippet = updateData.snippet;
    if (updateData.lastMessageAt !== undefined)
      updateFields.lastMessageAt = updateData.lastMessageAt;
    if (updateData.direction !== undefined)
      updateFields.direction = updateData.direction;
    if (updateData.phoneNumbers !== undefined)
      updateFields.phoneNumbers = ensurePhoneNumberVariants(
        updateData.phoneNumbers,
      );
    if (updateData.referral !== undefined)
      updateFields.referral = updateData.referral;
    if (updateData.lastInboundMessageAt !== undefined)
      updateFields.lastInboundMessageAt = updateData.lastInboundMessageAt;
    // Tin nhắn echo không cập nhật unreadCount và isRead
    // Echo từ app mình thì bỏ qua từ trước
    // Echo từ app khác không ảnh hưởng app mình
    if (updateData.unreadCount !== undefined && updateData.isEcho !== true)
      updateFields.unreadCount = updateData.unreadCount;
    if (updateData.isRead !== undefined && updateData.isEcho !== true)
      updateFields.isRead = updateData.isRead;
    if (updateData.conversationId !== undefined)
      updateFields.conversationId = updateData.conversationId;
    if (updateData.userName !== undefined)
      updateFields.userName = updateData.userName;
    if (updateData.referral !== undefined)
      updateFields.referral = updateData.referral;

    try {
      // Single update query
      await this.conversationRepo.update({ id: conversationId }, updateFields);

      // Return updated conversation
      const result =
        await this.getConversationByIdUseCase.execute(conversationId);
      if (!result) throw new Error("Failed to retrieve updated conversation");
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

      if (isDuplicateKeyError && updateData.conversationId) {
        // Nếu là duplicate key error khi update conversationId, query lại conversation đã tồn tại
        this.logger.warn(
          `Duplicate key detected when updating conversationId=${conversationId} to new conversationId=${updateData.conversationId}. Querying existing conversation.`,
        );

        // Lấy conversation hiện tại để lấy channelId
        const currentConversation =
          await this.getConversationByIdUseCase.execute(conversationId);
        if (!currentConversation) {
          throw new Error(`Conversation not found: ${conversationId}`);
        }

        // Query lại conversation theo conversationId mới và channelId
        const existingConversation = await this.conversationRepo.findOne({
          where: {
            conversationId: updateData.conversationId,
            channelId: currentConversation.channelId,
          },
        });

        if (existingConversation) {
          // Cập nhật conversation đã tồn tại với dữ liệu mới (trừ conversationId vì đã tồn tại)
          const updateFieldsWithoutConversationId = { ...updateFields };
          delete updateFieldsWithoutConversationId.conversationId;
          await this.conversationRepo.update(
            { id: existingConversation.id },
            updateFieldsWithoutConversationId,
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
            `Duplicate key error but conversation not found: conversationId=${updateData.conversationId}, channelId=${currentConversation.channelId}`,
          );
        }
      } else {
        // Nếu không phải duplicate key error, throw exception như bình thường
        throw error;
      }
    }
  }
}
