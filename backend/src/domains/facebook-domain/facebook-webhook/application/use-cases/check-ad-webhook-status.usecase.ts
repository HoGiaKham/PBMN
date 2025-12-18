import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UpdateAdChannelWebhookStatusUseCase } from "src/domains/channels/application/use-cases/update-ad-channel-webhook-status.usecase";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { AdChannelProviderEnum } from "src/domains/channels/application/shared/types/ad-channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import { FACEBOOK_WEBHOOK_STATUS_ENDPOINT } from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { WebhookSubscriptionResponse } from "../dto/webhook-subscription.dto";

@Injectable()
export class CheckAdWebhookStatusUseCase {
  private readonly logger = new Logger(CheckAdWebhookStatusUseCase.name);

  constructor(
    private readonly http: HttpService,
    private readonly updateAdChannelWebhookStatusUseCase: UpdateAdChannelWebhookStatusUseCase,
    @InjectRepository(AdChannel)
    private readonly adChannelRepo: Repository<AdChannel>,
  ) {}

  /**
   * Check webhook subscription status for a Facebook Ad Account
   *
   * @param userId - User ID
   * @param pageId - Facebook ad account ID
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
          await this.updateAdChannelWebhookStatusUseCase.execute(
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
          await this.updateAdChannelWebhookStatusUseCase.execute(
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

