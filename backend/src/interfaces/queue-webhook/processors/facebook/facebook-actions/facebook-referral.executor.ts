import { Inject, Injectable } from "@nestjs/common";
import { GetChannelByProviderIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-provider-id.usecase";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { ConversationAdClicksService } from "src/domains/conversation-ad-clicks/conversation-ad-clicks.service";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { IConversationRepository } from "src/domains/conversation/domain/repositories/conversation.repository.interface";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";
import { FacebookWebhookProducer } from "src/interfaces/queue-webhook/producers/facebook-webhook.producer";

@Injectable()
export class FacebookReferralExecutor implements IFacebookActionExecutor {
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_REFERRAL;

  constructor(
    private readonly getChannelByProviderIdUseCase: GetChannelByProviderIdUseCase,
    private readonly conversationAdClicksService: ConversationAdClicksService,
    @Inject(ConversationRepositoryToken)
    private readonly conversationRepository: IConversationRepository,
    private readonly facebookProducer: FacebookWebhookProducer,
  ) { }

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
      const channel = await this.getChannelByProviderIdUseCase.execute(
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
          await this.handleOpenThread(messaging, channel, payload);
          break;
        default:
          break;
      }

      return {
        success: true,
        description: "Referral processed successfully",
      };
    } catch (error) {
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

  private async handleOpenThread(
    messaging: any,
    channel: Channel,
    payload: { messaging: any; webhookLogId: string; entryId: string },
  ) {
    const { sender, referral, timestamp } = messaging;
    const { ad_id, source, ads_context_data } = referral;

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

    // Tìm và update conversation với referral nếu chưa có
    await this.updateConversationReferral(
      sender.id,
      channel.id,
      ad_id,
      source || "ADS",
      ads_context_data?.post_id,
      payload,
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
    postId: string | undefined,
    payload: { messaging: any; webhookLogId: string; entryId: string },
  ): Promise<void> {
    try {
      // Tìm conversation theo psid và channelId
      const conversation = await this.conversationRepository.findOne({
        psid,
        channelId,
      });

      if (!conversation) {
        // Tạo lại payload y chang payload ban đầu
        const retryPayload = {
          object: "page",
          entry: [
            {
              id:
                payload.entryId ||
                payload.messaging.recipient?.id ||
                payload.messaging.sender?.id ||
                "unknown",
              messaging: [payload.messaging],
            },
          ],
          _webhookLogId: payload.webhookLogId, // Lưu webhookLogId để tracking, ngang cấp với object
        };

        // Enqueue lại với delay 5 giây
        const delayMs = 5 * 1000; // 5 giây
        await this.facebookProducer.enqueueWebhook(
          {
            source: `facebook_referral_retry_conversation_not_found`,
            payload: retryPayload,
            webhookLogId: payload.webhookLogId,
          },
          { delay: delayMs },
        );

        return;
      }

      // Kiểm tra xem referral đã có chưa
      const existingReferrals = conversation.referral || [];

      // Kiểm tra xem adId đã tồn tại trong referral chưa
      const referralExists = existingReferrals.some((ref) => ref.adId === adId);

      if (referralExists) {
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
    } catch {
      // Không throw error để không ảnh hưởng đến flow chính
    }
  }
}
