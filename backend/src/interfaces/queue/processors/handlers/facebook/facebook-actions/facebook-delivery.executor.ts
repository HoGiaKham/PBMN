import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { FacebookConversationService } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.service";
import { FacebookMessageService } from "src/domains/facebook-domain/facebook-messages/facebook-message.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";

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
  ) { }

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
          } catch {
            this.logger.error(`Failed to process message ${mid}`);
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
   * 
   * Logic xử lý:
   * 1. Nếu chưa có conversation → Get từ Facebook và tạo mới trong DB
   * 2. Insert message hiện tại vào conversation
   * 3. Update snippet và gửi socket notification
   */
  private async processMessageByMid(
    mid: string,
    channel: Channel,
    accessToken: string,
    direction: "inbound" | "outbound",
    senderId: string,
    recipientId: string,
  ): Promise<void> {
    // 1. Lấy chi tiết message từ Facebook API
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

    // 2. Xác định PSID và pageId
    const psid = direction === "outbound" ? senderId : recipientId;
    const pageId = direction === "outbound" ? recipientId : senderId;

    // 3. Kiểm tra conversation trong DB
    let conversation = await this.facebookConversationService.getByPsid(psid);
    let userName: string | undefined = undefined;

    // 4. Nếu chưa có conversation → Get từ Facebook và tạo mới
    if (!conversation) {
      this.logger.log(
        `Conversation not found for PSID ${psid} - fetching from Facebook...`,
      );

      // Lấy thông tin conversation từ Facebook Graph API
      const fbConv =
        await this.facebookConversationService.getConversationsFromFacebookByPageId(
          pageId,
          accessToken,
          psid,
        );

      if (!fbConv) {
        this.logger.warn(`Facebook conversation not found for PSID ${psid} - skipping`);
        return;
      }

      // Extract userName từ participants hoặc senders
      const participants = fbConv.participants?.data || [];
      const senders = fbConv.senders?.data || [];

      const userParticipant =
        participants.find((p: any) => p.id === psid) ||
        participants.find((p: any) => p.id !== pageId);

      userName =
        userParticipant?.name ||
        senders.find((s: any) => s.id === psid)?.name ||
        undefined;

      // Tạo conversation mới trong DB (chưa có message nên snippet rỗng)
      conversation = await this.facebookConversationService.createOrUpdateConversation({
        conversationId: fbConv.id,
        psid: psid,
        userName: userName,
        snippet: "",
        unreadCount: 0,
        lastMessageAt: new Date(fbMessage.created_time),
        channelId: channel.id,
        conversationType: "inbox",
      });

      this.logger.log(`Created new conversation for PSID ${psid}, conversationId=${conversation?.id}`);
    } else {
      // Conversation đã tồn tại → lấy userName từ DB
      userName = conversation.userName || undefined;
    }

    // Nếu vẫn không có conversation → skip
    if (!conversation) {
      this.logger.warn(`Failed to create/retrieve conversation for PSID ${psid}`);
      return;
    }

    // 5. Xử lý attachments nếu có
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

    // 6. Insert message vào DB (chỉ tạo message, không xử lý conversation updates)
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

    // 7. Chuẩn bị dữ liệu để update conversation một lần
    const snippet = generateConversationSnippet(
      text,
      normalizedAttachments,
      direction,
      userName,
    );

    // Extract phone numbers từ message text
    const phoneNumbers = this.facebookConversationService.extractPhoneNumbers(text);

    // Chuẩn bị dữ liệu update conversation
    const conversationUpdateData: any = {
      snippet,
      lastMessageAt: new Date(fbMessage.created_time),
      direction,
    };

    // Thêm phone numbers nếu có
    if (phoneNumbers.length > 0) {
      const existingPhoneNumbers = conversation.phoneNumbers || [];
      const mergedPhoneNumbers = [...new Set([...existingPhoneNumbers, ...phoneNumbers])];
      conversationUpdateData.phoneNumbers = mergedPhoneNumbers;
    }

    // Update lastInboundMessageAt nếu message là inbound
    if (direction === "inbound") {
      conversationUpdateData.lastInboundMessageAt = new Date(fbMessage.created_time);
    }

    // 8. Update conversation một lần với tất cả dữ liệu
    const updatedConversation = await this.facebookConversationService.updateConversationBatch(
      conversation.id,
      conversationUpdateData,
    );

    // 10. Gửi socket notifications
    const roomId = `channel:${channel.id}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channel.id}:new_message`,
      newMessage as any,
    );
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channel.id}:conversation_update`,
      updatedConversation as any,
    );

    // this.logger.debug(
    //   `Successfully processed delivery message ${mid} for conversation ${conversation.id}`,
    // );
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
    } catch {
      return null;
    }
  }
}
