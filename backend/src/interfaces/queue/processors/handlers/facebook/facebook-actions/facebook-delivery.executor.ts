import { Injectable, Logger } from "@nestjs/common";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { FacebookConversationService } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.service";
import { FacebookMessageService } from "src/domains/facebook-domain/facebook-messages/facebook-message.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { HttpService } from "@nestjs/axios";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";

@Injectable()
export class FacebookDeliveryExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookDeliveryExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_DELIVERY;

  constructor(
    private readonly httpService: HttpService,
    private readonly notificationGateway: NotificationGateway,
    private readonly channelsService: ChannelsService,
    private readonly facebookMessageService: FacebookMessageService,
    private readonly facebookConversationService: FacebookConversationService,
  ) {}

  async execute(payload: any): Promise<HttpResult> {
    const objectType = payload?.object;
    if (objectType !== "page")
      return { success: false, message: "Invalid object type" };

    const processedCount = { success: 0, skipped: 0, failed: 0 };

    for (const entry of payload?.entry || []) {
      for (const msg of entry?.messaging || []) {
        const senderId = msg.sender?.id;
        const recipientId = msg.recipient?.id;
        const mids = msg.delivery?.mids || [];

        if (mids.length === 0) {
          this.logger.warn("No mids found in delivery webhook");
          continue;
        }

        // 🔹 Tìm channel (thử recipient trước, sau đó sender)
        let channel: Channel | undefined;
        let direction: "inbound" | "outbound" = "outbound";

        try {
          // Thử recipient trước (trường hợp user gửi đến page)
          channel = await this.channelsService.getByProviderId(
            recipientId,
            ChannelProviderEnum.FACEBOOK,
          );
          direction = "outbound";
        } catch {
          // Nếu không tìm thấy, thử sender (trường hợp page gửi đến user)
          try {
            channel = await this.channelsService.getByProviderId(
              senderId,
              ChannelProviderEnum.FACEBOOK,
            );
            direction = "inbound";
          } catch {
            this.logger.warn(
              `Channel not found for senderId=${senderId} or recipientId=${recipientId}`,
            );
            processedCount.skipped += mids.length;
            continue;
          }
        }

        if (!channel) {
          processedCount.skipped += mids.length;
          continue;
        }

        const accessToken = channel.accountChannels?.find(
          (u: any) => u.expiresAt && new Date(u.expiresAt) > new Date(),
        )?.accessToken;

        if (!accessToken) {
          this.logger.warn(`No valid access token for channel ${channel.id}`);
          processedCount.skipped += mids.length;
          continue;
        }

        // 🔹 Xử lý từng message ID
        for (const mid of mids) {
          try {
            await this.processMessageByMid(
              mid,
              channel,
              accessToken,
              direction,
              senderId,
              recipientId,
            );
            processedCount.success++;
          } catch (error) {
            this.logger.error(
              `Failed to process message ${mid}: ${error.message}`,
            );
            processedCount.failed++;
          }
        }
      }
    }

    this.logger.log(
      `Delivery processed: ${processedCount.success} success, ${processedCount.skipped} skipped, ${processedCount.failed} failed`,
    );

    return {
      success: true,
      message: `Processed ${processedCount.success}/${processedCount.success + processedCount.failed + processedCount.skipped} messages`,
    };
  }

  /**
   * Xử lý message dựa vào message ID (mid)
   */
  private async processMessageByMid(
    mid: string,
    channel: Channel,
    accessToken: string,
    direction: "inbound" | "outbound",
    senderId: string,
    recipientId: string,
  ): Promise<void> {
    // 1. ✅ Kiểm tra xem message đã tồn tại trong DB chưa (tránh duplicate)
    // const existingMessage =
    //   await this.facebookMessageService.getByMessageId(mid);
    // if (existingMessage) {
    //   this.logger.debug(
    //     `Message ${mid} already exists in DB (conversationId=${existingMessage.conversationId}), skipping`,
    //   );
    //   return;
    // }

    // 2. Lấy chi tiết message từ Facebook API
    const fbMessage = await this.getMessageDetailsFromFacebook(
      mid,
      accessToken,
    );
    if (!fbMessage) {
      this.logger.warn(
        `Cannot fetch message ${mid} from Facebook API - message may be deleted or access denied`,
      );
      return;
    }

    // 3. Xác định PSID
    // Với delivery webhook (ngược với message webhook):
    //   - recipient = page → outbound (message đã delivery, ban đầu user gửi đến page nhưng delivery xác nhận là outbound)
    //   - sender = page → inbound (message đã delivery, page gửi đến user)
    // PSID luôn là user (không phải page)
    const psid = direction === "outbound" ? senderId : recipientId;

    // 4. Kiểm tra conversation trong DB
    const conversation = await this.facebookConversationService.getByPsid(psid);
    let userName: string | undefined = undefined;

    // 5. Nếu chưa có conversation → SKIP (không sync trong delivery vì cần xử lý nhanh)
    // ⚠️ Message webhook sẽ lo việc sync khi tạo conversation mới
    if (!conversation) {
      this.logger.warn(
        `Conversation not found for PSID ${psid} - skipping delivery webhook (will be handled by message webhook)`,
      );
      return;
    }

    // Lấy userName từ conversation đã tồn tại
    userName = conversation.userName || undefined;

    // 6. Xử lý attachments nếu có
    const text = fbMessage.message || "";
    let normalizedAttachments: any = undefined;
    if (fbMessage.attachments) {
      normalizedAttachments =
        this.facebookMessageService.normalizeFacebookAttachments(
          fbMessage.attachments,
        );
    }

    // Xử lý sticker
    if (fbMessage.sticker) {
      if (!normalizedAttachments) normalizedAttachments = { data: [] };
      normalizedAttachments.data.push({
        id: `sticker_${fbMessage.id}`,
        type: "sticker",
        size: null,
        url:
          typeof fbMessage.sticker === "string"
            ? fbMessage.sticker
            : fbMessage.sticker.url,
        mimeType: "image/png",
        name: null,
      });
    }

    // 7. Lưu message vào DB
    const newMessage = await this.facebookMessageService.createMessage({
      messageId: mid,
      conversationId: conversation.id,
      channelId: channel.id,
      senderPsid: fbMessage.from?.id || senderId,
      senderName: fbMessage.from?.name || null,
      message: text,
      attachments: normalizedAttachments,
      sentAt: new Date(fbMessage.created_time),
      direction: direction,
    });

    // 8. Tính snippet sau khi đã có đầy đủ thông tin (text + attachments)
    const snippet = generateConversationSnippet(
      text,
      normalizedAttachments,
      direction,
      userName,
    );

    // 9. Update conversation với snippet (KHÔNG tác động unreadCount trong delivery)
    await this.facebookConversationService.updateConversationSnippetOnly({
      conversationId: conversation.id,
      snippet,
      lastMessageAt: new Date(fbMessage.created_time),
    });

    // Lấy lại conversation đã update để gửi socket
    const updatedConversation =
      await this.facebookConversationService.getByPsid(psid);

    // 10. Phát socket ra group
    const roomId = `channel:${channel.id}`;
    this.notificationGateway.sendToGroup(
      roomId,
      newMessage as any,
      `channel:${channel.id}:new_message`,
    );
    this.notificationGateway.sendToGroup(
      roomId,
      updatedConversation as any,
      `channel:${channel.id}:conversation_update`,
    );

    this.logger.debug(
      `Successfully processed delivery message ${mid} for conversation ${conversation.id}`,
    );
  }

  /**
   * Lấy chi tiết message từ Facebook Graph API
   */
  private async getMessageDetailsFromFacebook(
    mid: string,
    accessToken: string,
  ): Promise<any> {
    try {
      const url = `${FACEBOOK_GRAPH_API_URL}/${mid}`;
      const { data } = await this.httpService.axiosRef.get(url, {
        params: {
          access_token: accessToken,
          fields: "id,created_time,from,to,message,sticker,attachments",
        },
      });

      return data;
    } catch (error) {
      handleFacebookApiError(error);
      return null;
    }
  }
}
