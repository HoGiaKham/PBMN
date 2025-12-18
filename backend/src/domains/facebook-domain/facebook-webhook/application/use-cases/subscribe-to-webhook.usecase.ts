import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UpdateChannelWebhookStatusUseCase } from "src/domains/channels/application/use-cases/update-channel-webhook-status.usecase";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import {
  FACEBOOK_WEBHOOK_DEFAULT_FIELDS,
  FACEBOOK_WEBHOOK_SUBSCRIBE_ENDPOINT,
} from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_PAGES_QUERY } from "src/shared/value-objects/cache.constants";
import {
  WebhookSubscriptionDto,
  WebhookSubscriptionResponse,
} from "../dto/webhook-subscription.dto";

@Injectable()
export class SubscribeToWebhookUseCase {
  private readonly logger = new Logger(SubscribeToWebhookUseCase.name);

  constructor(
    private readonly http: HttpService,
    private readonly updateChannelWebhookStatusUseCase: UpdateChannelWebhookStatusUseCase,
    private readonly cacheService: CacheService,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  /**
   * Subscribe to Facebook page webhooks
   *
   * @param userId - User ID
   * @param dto - Webhook subscription data
   * @returns WebhookSubscriptionResponse
   */
  async execute(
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
          await this.updateChannelWebhookStatusUseCase.execute(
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
          await this.updateChannelWebhookStatusUseCase.execute(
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
        await this.updateChannelWebhookStatusUseCase.execute(
          channel.id,
          ChannelWebhookStatusEnum.ERROR,
        );
      }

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
}

