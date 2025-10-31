import { Injectable, Logger } from "@nestjs/common";
import { ChannelsService } from "src/domains/channels/channels.service";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { FacebookCommentsService } from "src/domains/facebook-domain/facebook-comments/facebook-comments.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";

@Injectable()
export class FacebookCommentExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookCommentExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_COMMENT;

  constructor(
    private readonly notificationGateway: NotificationGateway,
    private readonly channelsService: ChannelsService,
    private readonly facebookCommentsService: FacebookCommentsService,
  ) {}

  /**
   * Xử lý Facebook Comment webhook
   * Payload format:
   * {
   *   "object": "page",
   *   "entry": [{
   *     "id": "page_id",
   *     "changes": [{
   *       "field": "feed",
   *       "value": {
   *         "item": "comment",
   *         "comment_id": "...",
   *         "post_id": "...",
   *         "from": { "id": "...", "name": "..." },
   *         "message": "...",
   *         "created_time": 1234567890
   *       }
   *     }]
   *   }]
   * }
   */
  async execute(payload: any): Promise<HttpResult> {
    try {
      // Kiểm tra loại object - chỉ chấp nhận "page"
      const objectType = payload?.object;
      if (objectType !== "page") {
        return { success: false, message: "Invalid object type" };
      }

      const processedCount = { success: 0, skipped: 0, failed: 0 };

      // Duyệt qua tất cả entry từ webhook payload
      for (const entry of payload?.entry || []) {
        const pageId = entry?.id; // Page ID

        // Tìm channel theo page ID (providerId)
        let channel;
        try {
          channel = await this.channelsService.getByProviderId(
            pageId,
            ChannelProviderEnum.FACEBOOK,
          );
        } catch   {
          this.logger.warn(
            `Channel not found for pageId=${pageId}, skipping comment processing`,
          );
          processedCount.skipped++;
          continue;
        }

        // Duyệt qua các changes trong entry
        for (const change of entry?.changes || []) {
          if (change.field !== "feed" || change.value?.item !== "comment") {
            continue; // Bỏ qua nếu không phải comment
          }

          try {
            const value = change.value;
            const commentId = value.comment_id;
            const postId = value.post_id;
            const parentId = value.parent_id;
            const fromId = value.from?.id;
            const fromName = value.from?.name;
            const message = value.message;
            const createdTime = value.created_time
              ? new Date(value.created_time * 1000) // Convert Unix timestamp to Date
              : new Date();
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

            this.logger.log(
              `Comment saved: ${comment.id} on post ${postId} from ${fromName}`,
            );

            processedCount.success++;

            // TODO: Gửi notification qua websocket nếu cần
            // this.notificationGateway.sendCommentNotification(...);
          } catch (error) {
            this.logger.error(
              `Failed to process comment: ${error.message}`,
              error.stack,
            );
            processedCount.failed++;
          }
        }
      }

      this.logger.log(
        `Comments processed: ${processedCount.success} success, ${processedCount.skipped} skipped, ${processedCount.failed} failed`,
      );

      return {
        success: true,
        message: `Processed ${processedCount.success}/${processedCount.success + processedCount.failed + processedCount.skipped} comments`,
      };
    } catch (error) {
      this.logger.error(`Failed to execute comment webhook: ${error.message}`, error.stack);
      return {
        success: false,
        message: error.message,
      };
    }
  }
}
