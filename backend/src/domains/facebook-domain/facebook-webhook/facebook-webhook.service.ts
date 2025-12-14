import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AdChannelsService } from "src/domains/channels/ad-channels.service";
import { ChannelsService } from "src/domains/channels/channels.service";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { AdChannelProviderEnum } from "src/domains/channels/types/ad-channel-provider.type";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/types/channel-webhook-status.enum";
import {
  FACEBOOK_AD_ACCOUNT_WEBHOOK_DEFAULT_FIELDS,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_WEBHOOK_DEFAULT_FIELDS,
  FACEBOOK_WEBHOOK_STATUS_ENDPOINT,
  FACEBOOK_WEBHOOK_SUBSCRIBE_ENDPOINT,
  FACEBOOK_WEBHOOK_UNSUBSCRIBE_ENDPOINT,
} from "src/shared/value-objects/facebook.constants";
import { In, Repository } from "typeorm";
import {
  AdAccountWebhookBatchResponse,
  AdAccountWebhookSubscriptionDto,
  WebhookSubscriptionDto,
  WebhookSubscriptionResponse,
  WebhookUnsubscriptionDto,
} from "./dto/webhook-subscription.dto";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_PAGES_QUERY } from "src/shared/value-objects/cache.constants";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

@Injectable()
export class FacebookWebhookService {
  private readonly logger = new Logger(FacebookWebhookService.name);

  constructor(
    private readonly http: HttpService,
    private readonly channelService: ChannelsService,
    private readonly adChannelService: AdChannelsService,
    private readonly notificationGateway: NotificationGateway,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * Subscribe to Facebook page webhooks
   * @param userId - User ID
   * @param dto - Webhook subscription data
   * @returns WebhookSubscriptionResponse
   */
  async subscribeToWebhook(
    userId: string,
    dto: WebhookSubscriptionDto,
  ): Promise<WebhookSubscriptionResponse> {
    const { pageId, accessToken, subscribedFields } = dto;

    // Use default fields if not provided
    const fields =
      subscribedFields && subscribedFields.length > 0
        ? subscribedFields
        : FACEBOOK_WEBHOOK_DEFAULT_FIELDS;

    const fieldsParam = fields.join(",");
    const url = FACEBOOK_WEBHOOK_SUBSCRIBE_ENDPOINT(pageId);

    try {
      this.logger.log(
        `Subscribing to webhook for page ${pageId} with fields: ${fieldsParam}`,
      );

      const result = await this.http.axiosRef.post(
        url,
        {},
        {
          params: {
            subscribed_fields: fieldsParam,
            access_token: accessToken,
          },
        },
      );

      if (result.data?.success === true) {
        // Update channel webhook status to ACTIVE
        const channel = await this.channelRepo.findOne({
          where: {
            providerId: pageId,
            provider: ChannelProviderEnum.FACEBOOK,
          },
        });

        if (channel) {
          await this.channelService.updateWebhookStatus(
            channel.id,
            ChannelWebhookStatusEnum.ACTIVE,
          );
        }

        this.logger.log(
          `Successfully subscribed to webhook for page ${pageId}`,
        );

        return {
          success: true,
          message: `Successfully subscribed to webhook for page ${pageId}`,
          pageId,
          subscribedFields: fields,
          webhookStatus: ChannelWebhookStatusEnum.ACTIVE,
        };
      } else {
        // Handle unexpected response
        this.logger.warn(
          `Unexpected response when subscribing webhook for page ${pageId}: ${JSON.stringify(
            result.data,
          )}`,
        );

        // Update channel webhook status to ERROR
        const channel = await this.channelRepo.findOne({
          where: {
            providerId: pageId,
            provider: ChannelProviderEnum.FACEBOOK,
          },
        });

        if (channel) {
          await this.channelService.updateWebhookStatus(
            channel.id,
            ChannelWebhookStatusEnum.ERROR,
          );
        }

        return {
          success: false,
          message: `Failed to subscribe to webhook for page ${pageId}. Unexpected response: ${JSON.stringify(result.data)}`,
          pageId,
          subscribedFields: fields,
          webhookStatus: ChannelWebhookStatusEnum.ERROR,
        };
      }
    } catch (error) {
      this.logger.error(
        `Failed to subscribe webhook for page ${pageId}: ${error.message}`,
      );

      // Update channel webhook status to ERROR
      const channel = await this.channelRepo.findOne({
        where: {
          providerId: pageId,
          provider: ChannelProviderEnum.FACEBOOK,
        },
      });

      if (channel) {
        await this.channelService.updateWebhookStatus(
          channel.id,
          ChannelWebhookStatusEnum.ERROR,
        );
      }

      // handleFacebookApiError(error);

      return {
        success: false,
        message: `Failed to subscribe webhook for page ${pageId}: ${error.message}`,
        pageId,
        subscribedFields: fields,
        webhookStatus: ChannelWebhookStatusEnum.ERROR,
      };
    } finally {
      this.cacheService.deleteKeysByTag(`${FACEBOOK_PAGES_QUERY}:${userId}`);
    }
  }

  /**
   * Unsubscribe from Facebook page webhooks
   * @param userId - User ID
   * @param dto - Webhook unsubscription data
   * @returns WebhookSubscriptionResponse
   */
  async unsubscribeFromWebhook(
    userId: string,
    dto: WebhookUnsubscriptionDto,
  ): Promise<WebhookSubscriptionResponse> {
    const { pageId, accessToken } = dto;
    const url = FACEBOOK_WEBHOOK_UNSUBSCRIBE_ENDPOINT(pageId);

    try {
      this.logger.log(
        `[UnsubscribeWebhook] Checking for active connections for page ${pageId}`,
      );

      // 1. Find channel by pageId
      const channel = await this.channelRepo.findOne({
        where: {
          providerId: pageId,
          provider: ChannelProviderEnum.FACEBOOK,
        },
      });

      if (!channel) {
        this.logger.warn(
          `[UnsubscribeWebhook] Channel not found for pageId=${pageId}`,
        );
        return {
          success: false,
          message: `Channel not found for page ${pageId}`,
          pageId,
          webhookStatus: ChannelWebhookStatusEnum.ERROR,
        };
      }

      // 2. Check if any account_channel is still active for this channel
      const activeConnections = await this.accountChannelRepo.count({
        where: {
          channelId: channel.id,
          isActive: true,
        },
      });

      if (activeConnections > 0) {
        this.logger.warn(
          `[UnsubscribeWebhook] Cannot unsubscribe - ${activeConnections} active connection(s) exist for channelId=${channel.id}, pageId=${pageId}`,
        );
        return {
          success: false,
          message: `Không thể hủy đăng ký webhook. Còn ${activeConnections} tài khoản đang kết nối đến trang này. Vui lòng ngắt kết nối tất cả tài khoản trước.`,
          pageId,
          webhookStatus: channel.webhookStatus,
          activeConnections,
        };
      }

      // 3. No active connections, proceed with unsubscribe
      this.logger.log(
        `[UnsubscribeWebhook] No active connections found. Proceeding to unsubscribe webhook for page ${pageId}`,
      );

      await this.http.axiosRef.delete(url, {
        params: {
          access_token: accessToken,
        },
      });

      // 4. Update channel webhook status to INACTIVE
      await this.channelService.updateWebhookStatus(
        channel.id,
        ChannelWebhookStatusEnum.INACTIVE,
      );

      this.logger.log(
        `[UnsubscribeWebhook] Successfully unsubscribed from webhook for page ${pageId}`,
      );

      return {
        success: true,
        message: `Đã hủy đăng ký webhook thành công cho trang ${pageId}`,
        pageId,
        webhookStatus: ChannelWebhookStatusEnum.INACTIVE,
      };
    } catch (error) {
      this.logger.error(
        `[UnsubscribeWebhook] Failed to unsubscribe webhook for page ${pageId}: ${error.message}`,
        error.stack,
      );

      // Update channel webhook status to ERROR
      const channel = await this.channelRepo.findOne({
        where: {
          providerId: pageId,
          provider: ChannelProviderEnum.FACEBOOK,
        },
      });

      if (channel) {
        await this.channelService.updateWebhookStatus(
          channel.id,
          ChannelWebhookStatusEnum.ERROR,
        );
      }

      // handleFacebookApiError(error);

      return {
        success: false,
        message: `Lỗi khi hủy đăng ký webhook: ${error.message}`,
        pageId,
        webhookStatus: ChannelWebhookStatusEnum.ERROR,
      };
    } finally {
      this.cacheService.deleteKeysByTag(`${FACEBOOK_PAGES_QUERY}:${userId}`);
    }
  }

  /**
   * Check webhook subscription status for a Facebook page
   * @param userId - User ID
   * @param pageId - Facebook page ID
   * @param accessToken - Facebook access token
   * @returns WebhookSubscriptionResponse with subscription details
   */
  async checkWebhookStatus(
    userId: string,
    pageId: string,
    accessToken: string,
  ): Promise<WebhookSubscriptionResponse> {
    const url = FACEBOOK_WEBHOOK_STATUS_ENDPOINT(pageId);

    try {
      this.logger.log(`Checking webhook status for page ${pageId}`);

      const response = await this.http.axiosRef.get(url, {
        params: { access_token: accessToken },
      });

      const subscribedApps = response.data?.data || [];

      // Filter apps with subscribed fields
      const activeApps = subscribedApps
        .filter((app: any) => app.subscribed_fields?.length > 0)
        .map((app: any) => ({
          id: app.id,
          name: app.name || `App ${app.id}`,
          subscribedFields: app.subscribed_fields || [],
        }));

      if (activeApps.length > 0) {
        // Webhook is active
        const allSubscribedFields = activeApps.reduce((acc: string[], app) => {
          return [...acc, ...(app.subscribedFields || [])];
        }, []);

        const uniqueFields = [...new Set(allSubscribedFields)] as string[];

        // Update channel webhook status to ACTIVE
        const channel = await this.channelRepo.findOne({
          where: {
            providerId: pageId,
            provider: ChannelProviderEnum.FACEBOOK,
          },
        });

        if (channel) {
          await this.channelService.updateWebhookStatus(
            channel.id,
            ChannelWebhookStatusEnum.ACTIVE,
          );
        }

        return {
          success: true,
          message: `Webhook is active with ${activeApps.length} subscribed applications`,
          pageId,
          subscribedFields: uniqueFields,
          webhookStatus: ChannelWebhookStatusEnum.ACTIVE,
          subscribedApps: activeApps,
        };
      } else {
        // No active subscriptions
        const channel = await this.channelRepo.findOne({
          where: {
            providerId: pageId,
            provider: ChannelProviderEnum.FACEBOOK,
          },
        });

        if (channel) {
          await this.channelService.updateWebhookStatus(
            channel.id,
            ChannelWebhookStatusEnum.INACTIVE,
          );
        }

        return {
          success: true,
          message: "No active webhook subscriptions found",
          pageId,
          subscribedFields: [],
          webhookStatus: ChannelWebhookStatusEnum.INACTIVE,
          subscribedApps: [],
        };
      }
    } catch (error) {
      this.logger.error(
        `Failed to check webhook status for page ${pageId}: ${error.message}`,
      );

      const errorMsg = error.response?.data?.error?.message || error.message;

      return {
        success: false,
        message: `Failed to check webhook status: ${errorMsg}`,
        pageId,
        webhookStatus: ChannelWebhookStatusEnum.ERROR,
        subscribedApps: [],
      };
    }
  }

  /**
   * Check webhook subscription status for a Facebook page
   * @param userId - User ID
   * @param pageId - Facebook page ID
   * @param accessToken - Facebook access token
   * @returns WebhookSubscriptionResponse with subscription details
   */
  async checkAdWebhookStatus(
    userId: string,
    pageId: string,
    accessToken: string,
  ): Promise<WebhookSubscriptionResponse> {
    const url = FACEBOOK_WEBHOOK_STATUS_ENDPOINT(pageId);

    try {
      this.logger.log(`Checking webhook status for page ${pageId}`);

      const response = await this.http.axiosRef.get(url, {
        params: { access_token: accessToken },
      });

      const subscribedApps = response.data?.data || [];

      // Filter apps with subscribed fields

      if (subscribedApps.length > 0) {
        // Webhook is active

        // Update channel webhook status to ACTIVE
        const channel = await this.adChannelRepo.findOne({
          where: {
            adProviderId: pageId,
            provider: AdChannelProviderEnum.FACEBOOK_AD,
          },
        });

        if (channel) {
          await this.adChannelService.updateWebhookStatus(
            channel.id,
            ChannelWebhookStatusEnum.ACTIVE,
          );
        }

        return {
          success: true,
          message: `Webhook is active with ${subscribedApps.length} subscribed applications`,
          pageId,
          webhookStatus: subscribedApps.find(
            (app) => app.app_id === process.env.FACEBOOK_CLIENT_ID,
          )
            ? ChannelWebhookStatusEnum.ACTIVE
            : ChannelWebhookStatusEnum.INACTIVE,
          subscribedApps: subscribedApps,
        };
      } else {
        // No active subscriptions
        const channel = await this.adChannelRepo.findOne({
          where: {
            adProviderId: pageId,
            provider: AdChannelProviderEnum.FACEBOOK_AD,
          },
        });

        if (channel) {
          await this.channelService.updateWebhookStatus(
            channel.id,
            ChannelWebhookStatusEnum.INACTIVE,
          );
        }

        return {
          success: true,
          message: "No active webhook subscriptions found",
          pageId,
          subscribedFields: [],
          webhookStatus: ChannelWebhookStatusEnum.INACTIVE,
          subscribedApps: [],
        };
      }
    } catch (error) {
      this.logger.error(
        `Failed to check webhook status for page ${pageId}: ${error.message}`,
      );

      const errorMsg = error.response?.data?.error?.message || error.message;

      return {
        success: false,
        message: `Failed to check webhook status: ${errorMsg}`,
        pageId,
        webhookStatus: ChannelWebhookStatusEnum.ERROR,
        subscribedApps: [],
      };
    }
  }

  /**
   * Subscribe to webhooks for multiple Ad Accounts using batch API
   * @param userId - User ID
   * @param dto - Ad Account webhook subscription data
   * @returns AdAccountWebhookBatchResponse
   */
  async subscribeAdAccountsWebhook(
    userId: string,
    dto: AdAccountWebhookSubscriptionDto,
  ): Promise<AdAccountWebhookBatchResponse> {
    const { adAccountIds, accessToken, subscribedFields } = dto;

    // Use default fields if not provided
    const fields =
      subscribedFields && subscribedFields.length > 0
        ? subscribedFields
        : FACEBOOK_AD_ACCOUNT_WEBHOOK_DEFAULT_FIELDS;

    const subscribedFieldsParam = fields.join(",");

    try {
      this.logger.log(
        `Subscribing to webhooks for ${adAccountIds.length} ad accounts with fields: ${subscribedFieldsParam}`,
      );

      const chunkSize = 50;
      const results: any[] = [];
      const errors: string[] = [];

      // Process in chunks
      for (let i = 0; i < adAccountIds.length; i += chunkSize) {
        const chunk = adAccountIds.slice(i, i + chunkSize);

        const batchPayload = chunk.map((id) => ({
          method: "POST",
          relative_url: `${id}/subscribed_apps?subscribed_fields=${subscribedFieldsParam}`,
        }));

        try {
          const { data } = await this.http.axiosRef.post(
            FACEBOOK_GRAPH_API_URL,
            { batch: batchPayload },
            { params: { access_token: accessToken } },
          );

          results.push(...data);

          // Check for errors in batch response
          data.forEach((item: any, index: number) => {
            if (item.code !== 200) {
              errors.push(
                `Ad Account ${chunk[index]}: ${item.body?.error?.message || "Unknown error"}`,
              );
            }
          });

          this.logger.log(
            `[FacebookWebhook] Subscribed batch ${Math.floor(i / chunkSize) + 1}, size=${chunk.length}`,
          );
        } catch (err) {
          const errorMsg = `Batch ${Math.floor(i / chunkSize) + 1}: ${err.message}`;
          errors.push(errorMsg);
          this.logger.error(
            `[FacebookWebhook] Error subscribing batch: ${err.message}`,
            err.stack,
          );
        }
      }

      const successCount = results.filter((item) => item.code === 200).length;
      const errorCount = results.length - successCount;

      // Update webhook status in database
      await this.updateAdChannelsWebhookStatus(adAccountIds, successCount > 0);

      if (errorCount === 0) {
        this.logger.log(
          `Successfully subscribed to webhooks for all ${adAccountIds.length} ad accounts`,
        );

        return {
          success: true,
          message: `Successfully subscribed to webhooks for ${successCount} ad accounts`,
          adAccountIds,
          subscribedFields: fields,
          results,
        };
      } else if (successCount > 0) {
        this.logger.warn(
          `Partially subscribed to webhooks: ${successCount} success, ${errorCount} errors`,
        );

        return {
          success: false,
          message: `Partially subscribed: ${successCount} success, ${errorCount} errors. Errors: ${errors.join(", ")}`,
          adAccountIds,
          subscribedFields: fields,
          results,
        };
      } else {
        this.logger.error(
          `Failed to subscribe to webhooks for all ${adAccountIds.length} ad accounts`,
        );

        return {
          success: false,
          message: `Failed to subscribe to webhooks for all ad accounts. Errors: ${errors.join(", ")}`,
          adAccountIds,
          subscribedFields: fields,
          results,
        };
      }
    } catch (error) {
      this.logger.error(
        `Failed to subscribe ad accounts webhook: ${error.message}`,
      );

      return {
        success: false,
        message: `Failed to subscribe ad accounts webhook: ${error.message}`,
        adAccountIds,
        subscribedFields: fields,
        results: [],
      };
    }
  }

  /**
   * Subscribe to webhooks for Ad Accounts from job data
   * @param accountId - Account ID
   * @param accessToken - Facebook access token
   * @param adChannels - Array of ad channel objects with id property
   * @returns AdAccountWebhookBatchResponse
   */
  async subscribeAdAccountsFromJob(
    accountId: string,
    accessToken: string,
    adChannels: Array<{ id: string }>,
  ): Promise<AdAccountWebhookBatchResponse> {
    const adAccountIds = adChannels.map((a) => a.id);

    return this.subscribeAdAccountsWebhook(accountId, {
      adAccountIds,
      accessToken,
      subscribedFields: FACEBOOK_AD_ACCOUNT_WEBHOOK_DEFAULT_FIELDS,
    });
  }

  /**
   * Update webhook status for Ad Channels in database
   * @param adAccountIds - Array of ad account IDs
   * @param hasSuccess - Whether there was at least one successful subscription
   */
  private async updateAdChannelsWebhookStatus(
    adAccountIds: string[],
    hasSuccess: boolean,
  ): Promise<void> {
    try {
      const webhookStatus = hasSuccess
        ? ChannelWebhookStatusEnum.ACTIVE
        : ChannelWebhookStatusEnum.ERROR;

      await this.adChannelRepo.update(
        { adProviderId: In(adAccountIds) },
        { webhookStatus },
      );

      this.logger.log(
        `Updated webhook status to ${webhookStatus} for ${adAccountIds.length} ad channels`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update ad channels webhook status: ${error.message}`,
      );
    }
  }

  /**
   * Emit webhook status update via WebSocket for real-time UI updates
   * Catches any errors to prevent operation failure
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

  /**
   * Subscribe to webhooks for multiple Facebook Pages using batch API
   * @param userId - User ID
   * @param pages - Array of page objects with id and access_token
   * @param subscribedFields - Optional array of fields to subscribe to
   * @returns Batch response with success/error details for each page
   */
  async batchSubscribePagesWebhook(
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
                  await this.channelService.updateWebhookStatus(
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
                  await this.channelService.updateWebhookStatus(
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
                await this.channelService.updateWebhookStatus(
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
                await this.channelService.updateWebhookStatus(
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
   * Unsubscribe from webhooks for multiple Facebook Pages using batch API
   * @param userId - User ID
   * @param pages - Array of page objects with id and access_token
   * @returns Batch response with success/error details for each page
   */
  async batchUnsubscribePagesWebhook(
    userId: string,
    pages: Array<{ id: string; access_token: string; channelId?: string }>,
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
    try {
      this.logger.log(
        `[BatchUnsubscribe] Starting batch unsubscription for ${pages.length} pages`,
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
          method: "DELETE",
          relative_url: `${page.id}/subscribed_apps?access_token=${page.access_token}`,
        }));

        try {
          // this.logger.log(
          //   `[BatchUnsubscribe] Processing batch ${Math.floor(i / chunkSize) + 1}, size=${chunk.length}`,
          // );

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

              if (response.code === 200 || responseBody?.success === true) {
                // Success - update channel webhook status to INACTIVE
                if (page.channelId) {
                  await this.channelService.updateWebhookStatus(
                    page.channelId,
                    ChannelWebhookStatusEnum.INACTIVE,
                  );

                  // Emit WebSocket event for real-time UI update
                  this.emitWebhookStatusUpdate(
                    userId,
                    page.channelId,
                    page.id,
                    ChannelWebhookStatusEnum.INACTIVE,
                  );
                }

                results.push({
                  pageId: page.id,
                  channelId: page.channelId,
                  success: true,
                  webhookStatus: ChannelWebhookStatusEnum.INACTIVE,
                });

                // this.logger.log(
                //   `[BatchUnsubscribe] Page ${page.id} unsubscribed successfully`,
                // );
              } else {
                // Failed - update channel webhook status to ERROR
                const errorMsg =
                  responseBody?.error?.message || "Unknown error";

                if (page.channelId) {
                  await this.channelService.updateWebhookStatus(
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
                  `[BatchUnsubscribe] Page ${page.id} failed: ${errorMsg}`,
                );
              }
            } catch (parseError) {
              // Error parsing response
              if (page.channelId) {
                await this.channelService.updateWebhookStatus(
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

              // this.logger.error(
              //   `[BatchUnsubscribe] Failed to parse response for page ${page.id}: ${parseError.message}`,
              // );
            }
          }
        } catch (batchError) {
          // Batch request failed - mark all pages in this chunk as failed
          // this.logger.error(
          //   `[BatchUnsubscribe] Batch request failed for chunk ${Math.floor(i / chunkSize) + 1}: ${batchError.message}`,
          // );

          for (const page of chunk) {
            if (page.channelId) {
              try {
                await this.channelService.updateWebhookStatus(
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
              } catch {
                // this.logger.error(
                //   `[BatchUnsubscribe] Failed to update status for page ${page.id}: ${updateError.message}`,
                // );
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
          `[BatchUnsubscribe] All ${pages.length} pages unsubscribed successfully`,
        );
        return {
          success: true,
          message: `Successfully unsubscribed ${successCount} pages from webhooks`,
          results,
        };
      } else if (successCount > 0) {
        this.logger.warn(
          `[BatchUnsubscribe] Partial success: ${successCount} success, ${errorCount} errors`,
        );
        return {
          success: false,
          message: `Partially unsubscribed: ${successCount} success, ${errorCount} errors`,
          results,
        };
      } else {
        this.logger.error(
          `[BatchUnsubscribe] All ${pages.length} pages failed to unsubscribe`,
        );
        return {
          success: false,
          message: `Failed to unsubscribe all ${pages.length} pages`,
          results,
        };
      }
    } catch (error) {
      this.logger.error(
        `[BatchUnsubscribe] Critical error: ${error.message}`,
        error.stack,
      );

      return {
        success: false,
        message: `Critical error during batch unsubscription: ${error.message}`,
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
          `[BatchUnsubscribe] Failed to clear cache: ${cacheError.message}`,
        );
      }
    }
  }
}
