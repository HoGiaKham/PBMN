import { Inject, Injectable, Logger } from "@nestjs/common";
import { normalizeTimestampToDate } from "src/common/helper/date-time.helper";
import {
  ensurePhoneNumberVariants,
  extractPhoneNumbersWithVariants,
  mergePhoneNumberVariants,
  PhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";
import { GetChannelByProviderIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-provider-id.usecase";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { IConversationRepository } from "src/domains/conversation/domain/repositories/conversation.repository.interface";
import { CreateOrUpdateCommentFromWebhookUseCase } from "src/domains/facebook-domain/facebook-comments/application/use-cases/create-or-update-comment-from-webhook.usecase";
import { GetCommentByCommentIdUseCase } from "src/domains/facebook-domain/facebook-comments/application/use-cases/get-comment-by-comment-id.usecase";
import { GetConversationByPsidUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/get-conversation-by-psid.usecase";
import { UpsertConversationUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/upsert-conversation.usecase";
import { IMessageRepository } from "src/domains/message/domain/repositories/message.repository.interface";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";
import {
  ConversationRepositoryToken,
  MessageRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";

@Injectable()
export class FacebookCommentExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookCommentExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_COMMENT;

  constructor(
    private readonly notificationGateway: NotificationGateway,
    private readonly getChannelByProviderIdUseCase: GetChannelByProviderIdUseCase,
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    @Inject(MessageRepositoryToken)
    private readonly messageRepository: IMessageRepository,
    private readonly getConversationByPsidUseCase: GetConversationByPsidUseCase,
    private readonly createOrUpdateCommentFromWebhookUseCase: CreateOrUpdateCommentFromWebhookUseCase,
    private readonly getCommentByCommentIdUseCase: GetCommentByCommentIdUseCase,
    private readonly upsertConversationUseCase: UpsertConversationUseCase,
    private readonly telesaleProducer: TelesaleProducer,
  ) { }

  /**
   * Xử lý Facebook Comment webhook
   * Payload format: Mỗi executor nhận 1 entry (không phải mảng)
   * {
   *   "id": "page_id",
   *   "changes": [{
   *     "field": "feed",
   *     "value": {
   *       "item": "comment",
   *       "comment_id": "...",
   *       "post_id": "...",
   *       "from": { "id": "...", "name": "..." },
   *       "message": "...",
   *       "created_time": 1234567890
   *     }
   *   }]
   * }
   */
  async execute(payload: any): Promise<WebhookActionResult> {
    try {
      const { entryId, change, webhookLogId } = payload;

      // Tìm channel theo page ID (providerId)
      const channel = await this.getChannelByProviderIdUseCase
        .execute(entryId, ChannelProviderEnum.FACEBOOK)
        .catch(() => undefined);

      if (!channel) {
        return {
          success: false,
          isError: true,
          errors: [
            {
              type: "comment",
              message: `Channel not found for pageId=${entryId}`,
            },
          ],
        };
      }

      if (change.value?.verb === "add") {
        return await this.handleAddComment({ change, channel, entryId, webhookLogId });
      }

      return {
        success: true,
        description: `Processed comments`,
      };
    } catch (error) {
      return {
        success: false,
        isError: true,
        errors: [
          {
            type: "comment",
            message: error.message || "Unknown error",
            stack: error.stack,
          },
        ],
      };
    }
  }

  private async handleAddComment(payload: {
    change: any;
    channel: Channel;
    entryId: string;
    webhookLogId: string;
  }): Promise<WebhookActionResult> {
    try {
      const { change, channel, entryId, webhookLogId } = payload;
      const value = change.value;
      const commentId = value.comment_id;
      const postId = value.post_id;
      const parentId = value.parent_id;
      const fromId = value.from?.id;
      const fromName = value.from?.name;
      const message = value.message;
      const createdTime = normalizeTimestampToDate(value.created_time);
      const postData = value.post;

      // Lưu comment vào database
      const comment = await this.createOrUpdateCommentFromWebhookUseCase.execute({
        commentId,
        postId,
        parentId,
        channelId: channel.id,
        fromId,
        fromName,
        message,
        createdTime,
        postData,
        rawPayload: value,
      });

      const isPageComment = Boolean(fromId && entryId && fromId.toString() === entryId.toString());

      const direction: "inbound" | "outbound" = isPageComment ? "outbound" : "inbound";

      // Khởi tạo psid và conversationId với logic cơ bản
      let psid: string | undefined = isPageComment ? undefined : fromId;
      let conversationId: string = `${psid || ""}_${postId}`;

      // Nếu là page comment, tìm parent comment để lấy psid và postId từ comment gốc
      if (isPageComment) {
        if (!parentId) {
          throw new Error(
            `Cannot determine psid for page comment ${commentId}: missing parentId`,
          );
        }

        const parentComment = await this.getCommentByCommentIdUseCase.execute(parentId);

        if (!parentComment) {
          throw new Error(
            `Cannot determine psid for page comment ${commentId}: parent comment ${parentId} not found`,
          );
        }

        // Nếu parent comment cũng là từ page, không thể xác định psid
        if (parentComment.fromId === entryId.toString()) {
          throw new Error(
            `Cannot determine psid for page comment ${commentId}: parent comment ${parentId} is also from page ${entryId}`,
          );
        }

        // Cập nhật psid và conversationId từ parent comment
        psid = parentComment.fromId;
        conversationId = `${psid}_${parentComment.postId}`;
      }

      // Validation cuối cùng: psid và conversationId phải có giá trị hợp lệ
      if (!psid || psid.trim() === "") {
        throw new Error(
          `Invalid psid for comment ${commentId}: psid is required but was empty or undefined`,
        );
      }

      if (!conversationId || conversationId.trim() === "") {
        throw new Error(
          `Invalid conversationId for comment ${commentId}: conversationId is required but was empty or undefined`,
        );
      }

      // Sau validation, psid chắc chắn là string hợp lệ
      const validPsid: string = psid;

      // Tìm conversation hiện có để lấy phone numbers
      const conversation = await this.getConversationByPsidUseCase.execute({
        psid: validPsid,
        conversationId: conversationId,
        channelId: channel.id,
        conversationType: "comment",
      });

      // Xử lý phone numbers nếu là inbound message
      const phoneData = await this.extractAndMergePhoneNumbers(
        message,
        direction,
        conversation,
      );

      const updatedConversation = await this.upsertConversationUseCase.execute({
        conversationId: conversationId,
        psid: validPsid,
        userName: fromName,
        snippet: message ?? "",
        unreadCount: direction === "inbound" ? 1 : 0,
        direction: direction,
        lastMessageAt: createdTime,
        channelId: channel.id,
        conversationType: "comment",
        ...(direction === "inbound" && { lastInboundMessageAt: createdTime }),
        referral: [{
          source: "COMMENT",
          commentId: commentId,
          postId: postId,
          createdTime: createdTime,
        }],
        phoneNumbers: phoneData.mergedPhoneNumbers,
      });

      // Validate conversationId và channelId khớp với yêu cầu
      if (updatedConversation.conversationId !== conversationId || updatedConversation.channelId !== channel.id) {
        throw new Error(
          `Conversation mismatch: expected conversationId=${conversationId}, channelId=${channel.id}, but got conversationId=${updatedConversation.conversationId}, channelId=${updatedConversation.channelId}`,
        );
      }

      const savedMessage = await this.messageRepository.upsertMessage({
        messageId: commentId,
        conversationId: updatedConversation.id,
        channelId: channel.id,
        senderPsid: fromId,
        senderName: fromName,
        message: message ?? null,
        sentAt: createdTime,
        direction,
        fromInternal: false,
      });

      // Enqueue telesale task nếu có phone numbers mới
      if (direction === "inbound" && phoneData.hasNewPhones) {
        await this.enqueueTelesaleTaskIfNeeded(
          commentId,
          channel,
          conversationId,
          validPsid,
          fromName,
          message,
          createdTime,
          webhookLogId,
          phoneData,
        );
      }

      this.sendSocketNotifications(
        channel.id,
        savedMessage ?? {
          ...comment,
          direction,
        },
        updatedConversation,
        direction === "outbound",
      );

      return {
        success: true,
        description: `Comment saved: ${comment.id} on post ${postId} from ${fromName}`,
      };
    } catch (error) {
      return {
        success: false,
        isError: true,
        errors: [
          {
            type: "comment",
            message: error.message || "Unknown error",
          },
        ],
      };
    }
  }

  /**
   * Extract và merge phone numbers từ message text
   */
  private async extractAndMergePhoneNumbers(
    message: string | undefined,
    direction: "inbound" | "outbound",
    existingConversation: any,
  ): Promise<{
    extractedPhoneVariants: PhoneNumberVariants;
    mergedPhoneNumbers?: PhoneNumberVariants;
    hasNewPhones: boolean;
  }> {
    if (direction !== "inbound" || !message) {
      return {
        extractedPhoneVariants: [],
        hasNewPhones: false,
      };
    }

    // Extract phone numbers từ message
    const { variants: extractedPhoneVariants, normalized: normalizedPhones } =
      extractPhoneNumbersWithVariants(message);

    if (extractedPhoneVariants.length === 0) {
      return {
        extractedPhoneVariants: [],
        hasNewPhones: false,
      };
    }

    // Lấy phone numbers hiện có từ conversation
    const existingPhoneNumbers = ensurePhoneNumberVariants(
      existingConversation?.phoneNumbers,
    );

    // Tìm số điện thoại mới (chưa có trong conversation)
    const existingSet = new Set(
      existingPhoneNumbers.map((p) => p.international).filter(Boolean),
    );
    const newPhoneNumbers = normalizedPhones.filter(
      (phone) => !existingSet.has(phone),
    );

    // Merge phone numbers
    const mergedPhoneNumbers = mergePhoneNumberVariants(
      existingPhoneNumbers,
      extractedPhoneVariants,
    );

    return {
      extractedPhoneVariants,
      mergedPhoneNumbers,
      hasNewPhones: newPhoneNumbers.length > 0,
    };
  }

  /**
   * Enqueue telesale task nếu có phone numbers mới
   */
  private async enqueueTelesaleTaskIfNeeded(
    commentId: string,
    channel: Channel,
    conversationId: string,
    psid: string,
    fromName: string | undefined,
    message: string | undefined,
    createdTime: Date,
    webhookLogId: string,
    phoneData: {
      extractedPhoneVariants: PhoneNumberVariants;
      mergedPhoneNumbers?: PhoneNumberVariants;
      hasNewPhones: boolean;
    },
  ): Promise<void> {
    if (!phoneData.hasNewPhones || phoneData.extractedPhoneVariants.length === 0) {
      return;
    }

    try {
      const extractedPhones = ensurePhoneNumberVariants(
        phoneData.extractedPhoneVariants,
      );
      const allPhones = phoneData.mergedPhoneNumbers
        ? ensurePhoneNumberVariants(phoneData.mergedPhoneNumbers)
        : extractedPhones;

      await this.telesaleProducer.enqueueTelesaleTask({
        webhookLogId: webhookLogId,
        allPhoneNumbers: allPhones,
        newPhoneNumbers: extractedPhones,
        sourceType: TelesalesTaskSourceType.FACEBOOK_POST,
        metadata: {
          messageId: commentId,
          channelId: channel.id,
          providerId: channel.providerId,
          providerName: channel.providerName,
          conversationId,
          psid: psid, // Comment không có PSID
          text: message,
          senderName: fromName,
          receivedAt: createdTime.toISOString(),
        },
      });

      this.logger.debug(
        `Enqueued telesale task for comment ${commentId} with ${extractedPhones.length} phone numbers`,
      );
    } catch (error: any) {
      this.logger.error(
        `Failed to enqueue telesale task for comment ${commentId}: ${error.message}`,
      );
      // Không throw error để không làm gián đoạn xử lý comment
    }
  }

  private sendSocketNotifications(
    channelId: string,
    newMessage: any,
    updatedConversation: any,
    isOutbound: boolean,
  ): void {
    if (isOutbound === true) return;

    const roomId = `channel:${channelId}`;

    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:new_message`,
      newMessage,
    );

    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:conversation_update`,
      updatedConversation,
    );
  }
}
