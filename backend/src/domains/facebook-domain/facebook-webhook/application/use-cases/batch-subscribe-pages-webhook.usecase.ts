import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { UpdateChannelWebhookStatusUseCase } from "src/domains/channels/application/use-cases/update-channel-webhook-status.usecase";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import {
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_WEBHOOK_DEFAULT_FIELDS,
} from "src/shared/value-objects/facebook.constants";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_PAGES_QUERY } from "src/shared/value-objects/cache.constants";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

@Injectable()
export class BatchSubscribePagesWebhookUseCase {
  private readonly logger = new Logger(BatchSubscribePagesWebhookUseCase.name);

  constructor(
    private readonly http: HttpService,
    private readonly updateChannelWebhookStatusUseCase: UpdateChannelWebhookStatusUseCase,
    private readonly cacheService: CacheService,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  /**
   * Subscribe to webhooks for multiple Facebook Pages using batch API
   *
   * @param userId - User ID
   * @param pages - Array of page objects with id and access_token
   * @param subscribedFields - Optional array of fields to subscribe to
   * @returns Batch response with success/error details for each page
   */
  async execute(
    userId: string,
    pages: Array<{ id: string; access_token: string; channelId?: string }>,
    subscribedFields?: string[],
  ): Promise<{
    success: boolean;
    message: string;
    results: Array<{
      pageId: string;
      channelId?: string;
      success: boolean;
      webhookStatus: ChannelWebhookStatusEnum;
      error?: string;
    }>;
  }> {
    // Use default fields if not provided
    const fields =
      subscribedFields && subscribedFields.length > 0
        ? subscribedFields
        : FACEBOOK_WEBHOOK_DEFAULT_FIELDS;

    const fieldsParam = fields.join(",");

    try {
      this.logger.log(
        `[BatchSubscribe] Starting batch subscription for ${pages.length} pages with fields: ${fieldsParam}`,
      );

      const chunkSize = 50; // Facebook batch API limit
      const results: Array<{
        pageId: string;
        channelId?: string;
        success: boolean;
        webhookStatus: ChannelWebhookStatusEnum;
        error?: string;
      }> = [];

      // Process pages in chunks of 50
      for (let i = 0; i < pages.length; i += chunkSize) {
        const chunk = pages.slice(i, i + chunkSize);

        // Build batch requests
        const batchPayload = chunk.map((page) => ({
          method: "POST",
          relative_url: `${page.id}/subscribed_apps?subscribed_fields=${fieldsParam}&access_token=${page.access_token}`,
        }));

        try {
          this.logger.log(
            `[BatchSubscribe] Processing batch ${Math.floor(i / chunkSize) + 1}, size=${chunk.length}`,
          );

          // Use app access token for batch request
          const appAccessToken = `${process.env.FACEBOOK_CLIENT_ID}|${process.env.FACEBOOK_CLIENT_SECRET}`;

          const { data: batchResponse } = await this.http.axiosRef.post(
            FACEBOOK_GRAPH_API_URL,
            { batch: JSON.stringify(batchPayload) },
            { params: { access_token: appAccessToken } },
          );

          // Process each response in the batch
          for (let j = 0; j < chunk.length; j++) {
            const page = chunk[j];
            const response = batchResponse[j];

            try {
              // Parse response body
              const responseBody =
                typeof response.body === "string"
                  ? JSON.parse(response.body)
                  : response.body;

              if (response.code === 200 && responseBody?.success === true) {
                // Success - update channel webhook status to ACTIVE
                if (page.channelId) {
                  await this.updateChannelWebhookStatusUseCase.execute(
                    page.channelId,
                    ChannelWebhookStatusEnum.ACTIVE,
                  );

                  // Emit WebSocket event for real-time UI update
                  this.emitWebhookStatusUpdate(
                    userId,
                    page.channelId,
                    page.id,
                    ChannelWebhookStatusEnum.ACTIVE,
                  );
                }

                results.push({
                  pageId: page.id,
                  channelId: page.channelId,
                  success: true,
                  webhookStatus: ChannelWebhookStatusEnum.ACTIVE,
                });

                this.logger.log(
                  `[BatchSubscribe] Page ${page.id} subscribed successfully`,
                );
              } else {
                // Failed - update channel webhook status to ERROR
                const errorMsg =
                  responseBody?.error?.message || "Unknown error";

                if (page.channelId) {
                  await this.updateChannelWebhookStatusUseCase.execute(
                    page.channelId,
                    ChannelWebhookStatusEnum.ERROR,
                  );

                  // Emit WebSocket event for real-time UI update
                  this.emitWebhookStatusUpdate(
                    userId,
                    page.channelId,
                    page.id,
                    ChannelWebhookStatusEnum.ERROR,
                  );
                }

                results.push({
                  pageId: page.id,
                  channelId: page.channelId,
                  success: false,
                  webhookStatus: ChannelWebhookStatusEnum.ERROR,
                  error: errorMsg,
                });

                this.logger.warn(
                  `[BatchSubscribe] Page ${page.id} failed: ${errorMsg}`,
                );
              }
            } catch (parseError) {
              // Error parsing response
              if (page.channelId) {
                await this.updateChannelWebhookStatusUseCase.execute(
                  page.channelId,
                  ChannelWebhookStatusEnum.ERROR,
                );

                // Emit WebSocket event for real-time UI update
                this.emitWebhookStatusUpdate(
                  userId,
                  page.channelId,
                  page.id,
                  ChannelWebhookStatusEnum.ERROR,
                );
              }

              results.push({
                pageId: page.id,
                channelId: page.channelId,
                success: false,
                webhookStatus: ChannelWebhookStatusEnum.ERROR,
                error: `Parse error: ${parseError.message}`,
              });

              this.logger.error(
                `[BatchSubscribe] Failed to parse response for page ${page.id}: ${parseError.message}`,
              );
            }
          }
        } catch (batchError) {
          // Batch request failed - mark all pages in this chunk as failed
          this.logger.error(
            `[BatchSubscribe] Batch request failed for chunk ${Math.floor(i / chunkSize) + 1}: ${batchError.message}`,
          );

          for (const page of chunk) {
            if (page.channelId) {
              try {
                await this.updateChannelWebhookStatusUseCase.execute(
                  page.channelId,
                  ChannelWebhookStatusEnum.ERROR,
                );

                // Emit WebSocket event for real-time UI update
                this.emitWebhookStatusUpdate(
                  userId,
                  page.channelId,
                  page.id,
                  ChannelWebhookStatusEnum.ERROR,
                );
              } catch (updateError) {
                this.logger.error(
                  `[BatchSubscribe] Failed to update status for page ${page.id}: ${updateError.message}`,
                );
              }
            }

            results.push({
              pageId: page.id,
              channelId: page.channelId,
              success: false,
              webhookStatus: ChannelWebhookStatusEnum.ERROR,
              error: `Batch request failed: ${batchError.message}`,
            });
          }
        }
      }

      // Calculate success/error counts
      const successCount = results.filter((r) => r.success).length;
      const errorCount = results.length - successCount;

      if (errorCount === 0) {
        this.logger.log(
          `[BatchSubscribe] All ${pages.length} pages subscribed successfully`,
        );
        return {
          success: true,
          message: `Successfully subscribed ${successCount} pages to webhooks`,
          results,
        };
      } else if (successCount > 0) {
        this.logger.warn(
          `[BatchSubscribe] Partial success: ${successCount} success, ${errorCount} errors`,
        );
        return {
          success: false,
          message: `Partially subscribed: ${successCount} success, ${errorCount} errors`,
          results,
        };
      } else {
        this.logger.error(
          `[BatchSubscribe] All ${pages.length} pages failed to subscribe`,
        );
        return {
          success: false,
          message: `Failed to subscribe all ${pages.length} pages`,
          results,
        };
      }
    } catch (error) {
      this.logger.error(
        `[BatchSubscribe] Critical error: ${error.message}`,
        error.stack,
      );

      return {
        success: false,
        message: `Critical error during batch subscription: ${error.message}`,
        results: pages.map((page) => ({
          pageId: page.id,
          channelId: page.channelId,
          success: false,
          webhookStatus: ChannelWebhookStatusEnum.ERROR,
          error: error.message,
        })),
      };
    } finally {
      // Invalidate cache for this user
      try {
        await this.cacheService.deleteKeysByTag(
          `${FACEBOOK_PAGES_QUERY}:${userId}`,
        );
      } catch (cacheError) {
        this.logger.error(
          `[BatchSubscribe] Failed to clear cache: ${cacheError.message}`,
        );
      }
    }
  }

  /**
   * Emit webhook status update via WebSocket for real-time UI updates
   */
  private emitWebhookStatusUpdate(
    userId: string,
    channelId: string,
    pageId: string,
    webhookStatus: ChannelWebhookStatusEnum,
  ) {
    try {
      this.notificationGateway.sendToUser(userId, "facebook:webhook-status", {
        channelId,
        pageId,
        webhookStatus,
      });
    } catch (error) {
      this.logger.error(
        `[FacebookWebhook] Failed to emit webhook status update: ${error.message}`,
      );
    }
  }
}

