import { Inject, Injectable, Logger } from "@nestjs/common";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { ConversationAdClicksService } from "src/domains/conversation-ad-clicks/conversation-ad-clicks.service";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { IConversationRepository } from "src/domains/conversation/domain/repositories/conversation.repository.interface";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";

@Injectable()
export class FacebookReferralExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookReferralExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_REFERRAL;

  constructor(
    private readonly channelsService: ChannelsService,
    private readonly conversationAdClicksService: ConversationAdClicksService,
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
  ) {}

  async execute(payload: {
    messaging: any;
    webhookLogId: string;
    entryId: string;
  }): Promise<WebhookActionResult> {
    const { messaging, entryId } = payload;
    const referral = messaging.referral;

    if (!referral) {
      return {
        success: false,
        isError: true,
        errors: [
          {
            type: "referral",
            message: "Invalid payload: missing referral",
          },
        ],
      };
    }

    try {
      const channel = await this.channelsService.getByProviderId(
        entryId,
        ChannelProviderEnum.FACEBOOK,
      );

      if (!channel) {
        return {
          success: false,
          isError: true,
          errors: [
            {
              type: "referral",
              message: "Channel not found",
            },
          ],
        };
      }

      const accessToken = channel.accountChannels?.find(
        (u: any) => u.expiresAt && new Date(u.expiresAt) > new Date(),
      )?.accessToken;

      if (!accessToken) {
        this.logger.warn(`No valid access token for channel ${channel.id}`);
        return {
          success: false,
          isError: true,
          errors: [
            {
              type: "referral",
              message: "No valid access token",
            },
          ],
        };
      }

      // Xử lý referral logic
      switch (referral.type) {
        case "OPEN_THREAD":
          await this.handleOpenThread(messaging, channel);
          break;
        default:
          this.logger.warn(`Unknown referral type: ${referral.type}`);
          break;
      }

      return {
        success: true,
        description: "Referral processed successfully",
      };
    } catch (error) {
      this.logger.error(`Failed to process referral: ${error.message}`);
      return {
        success: false,
        isError: true,
        errors: [
          {
            type: "referral",
            message: `Failed to process referral: ${error.message || "Unknown error"}`,
            stack: error.stack,
          },
        ],
      };
    }
  }

  private async handleOpenThread(messaging: any, channel: Channel) {
    const { sender, referral, timestamp } = messaging;
    const { ad_id, source, ads_context_data } = referral;

    this.logger.log(
      `Handling open thread for sender ${sender.id}, ad_id=${ad_id}, post_id=${ads_context_data?.post_id}, timestamp=${timestamp}`,
    );

    // Tạo conversation ad click từ referral data
    await this.conversationAdClicksService.create({
      psid: sender.id,
      channelId: channel.id,
      adId: ad_id,
      source: source || "ADS",
      postId: ads_context_data?.post_id,
      adTitle: ads_context_data?.ad_title,
      videoUrl: ads_context_data?.video_url,
      photoUrl: ads_context_data?.photo_url,
      timestamp: new Date(timestamp * 1000), // Convert Unix timestamp to Date
    });

    this.logger.log(
      `Created conversation ad click for sender ${sender.id}, adId=${ad_id}`,
    );

    // Tìm và update conversation với referral nếu chưa có
    await this.updateConversationReferral(
      sender.id,
      channel.id,
      ad_id,
      source || "ADS",
      ads_context_data?.post_id,
    );
  }

  /**
   * Tìm conversation theo psid và channelId, update referral nếu chưa có
   */
  private async updateConversationReferral(
    psid: string,
    channelId: string,
    adId: string,
    source: string,
    postId?: string,
  ): Promise<void> {
    try {
      // Tìm conversation theo psid và channelId
      const conversation = await this.conversationRepository.findOne({
        psid,
        channelId,
      });

      if (!conversation) {
        this.logger.debug(
          `Conversation not found for psid=${psid}, channelId=${channelId}`,
        );
        return;
      }

      // Kiểm tra xem referral đã có chưa
      const existingReferrals = conversation.referral || [];

      // Kiểm tra xem adId đã tồn tại trong referral chưa
      const referralExists = existingReferrals.some((ref) => ref.adId === adId);

      if (referralExists) {
        this.logger.debug(
          `Referral already exists for conversation ${conversation.id}, adId=${adId}`,
        );
        return;
      }

      // Thêm referral mới vào mảng
      const newReferral = {
        adId,
        source,
        postId: postId || undefined,
      };

      const updatedReferrals = [...existingReferrals, newReferral];

      // Update conversation với referral mới
      await this.conversationRepository.update(conversation.id, {
        referral: updatedReferrals,
      });

      this.logger.log(
        `Updated conversation ${conversation.id} with referral adId=${adId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to update conversation referral: ${error.message}`,
        error.stack,
      );
      // Không throw error để không ảnh hưởng đến flow chính
    }
  }
}
