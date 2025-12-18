import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UpdateChannelWebhookStatusUseCase } from "src/domains/channels/application/use-cases/update-channel-webhook-status.usecase";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import { FACEBOOK_WEBHOOK_STATUS_ENDPOINT } from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { WebhookSubscriptionResponse } from "../dto/webhook-subscription.dto";

@Injectable()
export class CheckWebhookStatusUseCase {
  private readonly logger = new Logger(CheckWebhookStatusUseCase.name);

  constructor(
    private readonly http: HttpService,
    private readonly updateChannelWebhookStatusUseCase: UpdateChannelWebhookStatusUseCase,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
  ) {}

  /**
   * Check webhook subscription status for a Facebook page
   *
   * @param userId - User ID
   * @param pageId - Facebook page ID
   * @param accessToken - Facebook access token
   * @returns WebhookSubscriptionResponse with subscription details
   */
  async execute(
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
          await this.updateChannelWebhookStatusUseCase.execute(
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
          await this.updateChannelWebhookStatusUseCase.execute(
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
}

