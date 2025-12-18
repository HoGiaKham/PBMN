import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { UpdateChannelWebhookStatusUseCase } from "src/domains/channels/application/use-cases/update-channel-webhook-status.usecase";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "src/domains/channels/application/shared/types/channel-webhook-status.enum";
import { FACEBOOK_WEBHOOK_UNSUBSCRIBE_ENDPOINT } from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { FACEBOOK_PAGES_QUERY } from "src/shared/value-objects/cache.constants";
import {
  WebhookUnsubscriptionDto,
  WebhookSubscriptionResponse,
} from "../dto/webhook-subscription.dto";

@Injectable()
export class UnsubscribeFromWebhookUseCase {
  private readonly logger = new Logger(UnsubscribeFromWebhookUseCase.name);

  constructor(
    private readonly http: HttpService,
    private readonly updateChannelWebhookStatusUseCase: UpdateChannelWebhookStatusUseCase,
    private readonly cacheService: CacheService,
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepo: Repository<AccountChannel>,
  ) {}

  /**
   * Unsubscribe from Facebook page webhooks
   *
   * @param userId - User ID
   * @param dto - Webhook unsubscription data
   * @returns WebhookSubscriptionResponse
   */
  async execute(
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
      await this.updateChannelWebhookStatusUseCase.execute(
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
        await this.updateChannelWebhookStatusUseCase.execute(
          channel.id,
          ChannelWebhookStatusEnum.ERROR,
        );
      }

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
}

