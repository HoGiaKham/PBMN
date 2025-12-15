import { Inject, Injectable, Logger } from "@nestjs/common";
import { normalizeTimestampToDate } from "src/common/helper/date-time.helper";
import { ChannelsService } from "src/domains/channels/channels.service";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { FacebookCommentsService } from "src/domains/facebook-domain/facebook-comments/facebook-comments.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { IConversationRepository } from "src/domains/conversation/domain/repositories/conversation.repository.interface";
import { IMessageRepository } from "src/domains/message/domain/repositories/message.repository.interface";
import {
  ConversationRepositoryToken,
  MessageRepositoryToken,
} from "src/shared/tokens/di.tokens";
import { MessageEntity } from "src/domains/message/domain/entities/message.entity";

@Injectable()
export class FacebookCommentExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookCommentExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_COMMENT;

  constructor(
    private readonly notificationGateway: NotificationGateway,
    private readonly channelsService: ChannelsService,
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    @Inject(MessageRepositoryToken)
    private readonly messageRepository: IMessageRepository,
    private readonly facebookCommentsService: FacebookCommentsService,
  ) {}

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
      const { entryId, change } = payload;

      // Tìm channel theo page ID (providerId)
      const channel = await this.channelsService
        .getByProviderId(entryId, ChannelProviderEnum.FACEBOOK)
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
        return await this.handleAddComment({ change, channel, entryId });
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
  }): Promise<WebhookActionResult> {
    try {
      const { change, channel, entryId } = payload;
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
      const comment = await this.facebookCommentsService.createOrUpdateComment({
        commentId,
        postId,
        parentId,
        channelId: channel.id,
        fromId,
        fromName,
        message,
        createdTime,
        postData,
        rawPayload: value, // Lưu toàn bộ value để debug
      });

      const isPageComment = Boolean(
        fromId && entryId && fromId.toString() === entryId.toString(),
      );
      // if (isPageComment) {

      // }
      const direction: "inbound" | "outbound" = isPageComment
        ? "outbound"
        : "inbound";
      const psid = isPageComment ? undefined : fromId;
      const conversationId = `comment_${commentId}`;

      await this.conversationRepository.upsertByConditions(
        {
          conversationId,
          channelId: channel.id,
        },
        {
          psid,
          userName: fromName,
          snippet: message ?? "",
          unreadCount: direction === "inbound" ? 1 : 0,
          isRead: direction === "inbound" ? false : true,
          lastMessageAt: createdTime,
          conversationType: "comment",
          direction,
        },
      );

      const updatedConversation = await this.conversationRepository.findOne({
        conversationId,
        channelId: channel.id,
      });

      let savedMessage: MessageEntity | null = null;

      if (updatedConversation) {
        savedMessage = await this.messageRepository.upsertMessage({
          messageId: commentId,
          conversationId: updatedConversation.id,
          channelId: channel.id,
          senderPsid: fromId ?? psid,
          senderName: fromName,
          message: message ?? null,
          sentAt: createdTime,
          direction,
          fromInternal: false,
        });

        this.sendSocketNotifications(
          channel.id,
          savedMessage ?? {
            ...comment,
            direction,
          },
          updatedConversation,
          direction === "outbound",
        );
      }

      this.logger.log(
        `Comment saved: ${comment.id} on post ${postId} from ${fromName}`,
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
