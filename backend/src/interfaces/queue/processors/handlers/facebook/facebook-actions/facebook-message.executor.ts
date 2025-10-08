import { Injectable } from "@nestjs/common";
import { randomUUID } from "crypto";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { FacebookConversationService } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.service";
import { FacebookMessageService } from "src/domains/facebook-domain/facebook-messages/facebook-message.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";

@Injectable()
export class FacebookMessageExecutor implements IFacebookActionExecutor {
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_MESSAGE;

  constructor(
    private readonly notificationGateway: NotificationGateway,
    private readonly channelsService: ChannelsService,
    private readonly facebookMessageService: FacebookMessageService,
    private readonly facebookConversationService: FacebookConversationService,
  ) { }

  async execute(payload: any): Promise<HttpResult> {
    const objectType = payload?.object;

    if (objectType !== "page") return { success: false, message: "Invalid object type" };

    payload?.entry?.forEach(async (entry: any) => {
      entry?.messaging?.forEach(async (msg: any) => {
        const senderId = msg.sender?.id; // Người gửi
        const recipientId = msg.recipient?.id; // Người nhận
        // Inbound: Tin nhắn từ user
        // Outbound: Tin nhắn từ page
        let direction: "inbound" | "outbound" = "inbound"; // Giả định trường hợp 1 người gửi là user

        // Tìm kiếm channel
        let channel: Channel | undefined;
        try {
          // Tìm kiếm channel khi người gửi là user => Vậy thì tìm theo id của người nhận (page)
          channel = await this.channelsService.getByProviderId(recipientId, ChannelProviderEnum.FACEBOOK);
        } catch {
          if (!channel) {
            direction = "outbound"; // Giả định trường hợp 1 người gửi là page
            // Tìm kiếm channle khi người gửi là page => Vậy thì tìm theo id của người gửi (page)
            channel = await this.channelsService.getByProviderId(senderId, ChannelProviderEnum.FACEBOOK);
          }
        }

        if (!channel) {
          return { success: false, message: "Channel not found" };
        }
        const accessToken =
          channel.accountChannels
            ?.find((u: any) => u.expiresAt && new Date(u.expiresAt) > new Date())
            ?.accessToken

        const text = msg.message?.text;
        const mid = msg.message?.mid;
        const timestamp = msg.timestamp;
        const date = new Date(timestamp);

        const conversation = await this.facebookConversationService.getByPsid(direction === "inbound" ? senderId : recipientId);
        if (!conversation) {
          // Chưa có cuộc hội thoại => Đây là tin nhắn đầu tiên => Tạo mới conversation
          // return { success: false, message: "Conversation not found" };
          return
        }
        let normalizedAttachments: any = undefined;
        if (msg.message?.attachments && accessToken) {
          const message = await this.facebookMessageService.getMessageFromFacebook(mid, accessToken);

          normalizedAttachments = message.attachments
            ? this.facebookMessageService.normalizeFacebookAttachments(message.attachments)
            : undefined;

          if (message.sticker) {
            // Nếu attachments đang là undefined → khởi tạo
            if (!normalizedAttachments) {
              normalizedAttachments = { data: [] };
            }

            normalizedAttachments.data.push({
              id: `sticker_${message.id}`,
              type: 'sticker',
              size: null,
              url: typeof message.sticker === 'string' ? message.sticker : message.sticker.url,
              mimeType: 'image/png',
              name: null,
            });
          }
        }

        const message = await this.facebookMessageService.createMessage({
          messageId: `${mid}-${randomUUID()}`,
          conversationId: conversation.id,
          channelId: channel.id,
          senderPsid: senderId,
          senderName: msg.sender?.name,
          message: text,
          attachments: normalizedAttachments,
          sentAt: date,
          direction: direction,
        });

        // Cập nhật conversation với tin nhắn mới
        // Tạo snippet từ text hoặc từ attachments
        let snippet = text || "";
        if (!snippet && msg.message?.attachments?.length > 0) {
          snippet = "[Attachment]";
        }
        // Giới hạn snippet ở 200 ký tự
        if (snippet.length > 200) {
          snippet = snippet.substring(0, 200) + "...";
        }

        const updatedConversation = await this.facebookConversationService.updateConversationOnNewMessage({
          conversationId: conversation.id,
          snippet: snippet,
          lastMessageAt: date,
          direction: direction,
        });

        // Công việc càn làm
        // Gửi thông báo cho user
        // Truyền socket đến các user listen cùng 1 channel
        // Truyền socket đến các user listen cùng 1 conversation
        const roomId = `channel:${channel.id}`;

        this.notificationGateway.sendToGroup(
          roomId,
          message as any,
          `channel:${channel.id}:new_message`
        );

        this.notificationGateway.sendToGroup(
          roomId,
          updatedConversation as any,
          `channel:${channel.id}:conversation_update`
        );

      });
    });

    return { success: true, message: "Facebook message executed successfully" };
  }
}
