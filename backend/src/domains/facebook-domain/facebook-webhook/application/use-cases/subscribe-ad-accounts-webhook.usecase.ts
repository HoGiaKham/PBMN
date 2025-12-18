import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import {
  FACEBOOK_AD_ACCOUNT_WEBHOOK_DEFAULT_FIELDS,
  FACEBOOK_GRAPH_API_URL,
} from "src/shared/value-objects/facebook.constants";
import { In, Repository } from "typeorm";
import {
  AdAccountWebhookSubscriptionDto,
  AdAccountWebhookBatchResponse,
} from "../dto/webhook-subscription.dto";

@Injectable()
export class SubscribeAdAccountsWebhookUseCase {
  private readonly logger = new Logger(SubscribeAdAccountsWebhookUseCase.name);

  constructor(
    private readonly http: HttpService,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
  ) {}

  /**
   * Subscribe to webhooks for multiple Ad Accounts using batch API
   *
   * @param userId - User ID
   * @param dto - Ad Account webhook subscription data
   * @returns AdAccountWebhookBatchResponse
   */
  async execute(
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
   * Update webhook status for Ad Channels in database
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
}

