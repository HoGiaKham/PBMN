import { Injectable } from "@nestjs/common";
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
  ) {}

  async execute(payload: any): Promise<HttpResult> {
    const objectType = payload?.object;
    if (objectType !== "page") return { success: false, message: "Invalid object type" };

    payload?.entry?.forEach(async (entry: any) => {
      entry?.messaging?.forEach(async (msg: any) => {
        const senderId = msg.sender?.id;
        const recipientId = msg.recipient?.id;

        // 🔹 Xác định hướng tin nhắn
        let direction: "inbound" | "outbound" = "inbound";
        let channel: Channel | undefined;

        // 🔹 Tìm channel theo pageId
        try {
          channel = await this.channelsService.getByProviderId(recipientId, ChannelProviderEnum.FACEBOOK);
        } catch {
          if (!channel) {
            direction = "outbound";
            channel = await this.channelsService.getByProviderId(senderId, ChannelProviderEnum.FACEBOOK);
          }
        }

        if (!channel) return { success: false, message: "Channel not found" };

        const accessToken = channel.accountChannels
          ?.find((u: any) => u.expiresAt && new Date(u.expiresAt) > new Date())
          ?.accessToken;
        if (!accessToken) return;

        const text = msg.message?.text;
        const mid = msg.message?.mid;
        const timestamp = msg.timestamp;
        const date = new Date(timestamp);

        const psid = direction === "inbound" ? senderId : recipientId;
        const pageId = direction === "inbound" ? recipientId : senderId;

        // Tính snippet từ message hiện tại
        let snippet = text || "";
        if (!snippet && msg.message?.attachments?.length > 0) snippet = "[Attachment]";
        if (snippet.length > 200) snippet = snippet.substring(0, 200) + "...";

        // ✅ 1. Kiểm tra conversation trong DB trước
        let conversation = await this.facebookConversationService.getByPsid(psid);
        let isNewConversation = false;

        // ✅ 2. Nếu chưa có → gọi FB API để lấy conversation rồi upsert
        if (!conversation) {
          const fbConv = await this.facebookConversationService.getConversationsFromFacebookByPageId(
            pageId,
            accessToken,
            psid
          );

          if (fbConv) {
            // 🔹 Lấy userName từ participants hoặc senders (userName luôn là tên của user, không phải page)
            const participants = fbConv.participants?.data || [];
            const senders = fbConv.senders?.data || [];
            
            // Tìm user trong participants (người có ID = psid hoặc ID khác pageId)
            const userParticipant = participants.find((p: any) => p.id === psid) || 
                                   participants.find((p: any) => p.id !== pageId);
            
            // Nếu không tìm thấy trong participants, tìm trong senders
            const userName = userParticipant?.name || 
                           senders.find((s: any) => s.id === psid)?.name || 
                           null;

            // 🔹 Dùng luôn snippet từ message hiện tại thay vì từ FB để tránh update 2 lần
            await this.facebookConversationService.upsertConversation({
              conversationId: fbConv.id,
              psid: psid,
              userName: userName,
              snippet: snippet,
              unreadCount: direction === "inbound" ? 1 : 0,
              lastMessageAt: date,
              channelId: channel.id,
            });

            isNewConversation = true;
            // 🔁 Lấy lại conversation từ DB
            conversation = await this.facebookConversationService.getByPsid(psid);
          } else {
            // Trường hợp FB chưa sync kịp
            return;
          }
        }

        if (!conversation) return;

        // ✅ 3. Xử lý attachments nếu có
        let normalizedAttachments: any = undefined;
        if (msg.message?.attachments && accessToken) {
          const fbMessage = await this.facebookMessageService.getMessageFromFacebook(mid, accessToken);
          normalizedAttachments = fbMessage.attachments
            ? this.facebookMessageService.normalizeFacebookAttachments(fbMessage.attachments)
            : undefined;

          if (fbMessage.sticker) {
            if (!normalizedAttachments) normalizedAttachments = { data: [] };
            normalizedAttachments.data.push({
              id: `sticker_${fbMessage.id}`,
              type: "sticker",
              size: null,
              url: typeof fbMessage.sticker === "string" ? fbMessage.sticker : fbMessage.sticker.url,
              mimeType: "image/png",
              name: null,
            });
          }
        }

        // ✅ 4. Lưu message vào DB
        const newMessage = await this.facebookMessageService.createMessage({
          messageId: `${mid}`,
          // messageId: `${mid}-${randomUUID()}`,
          conversationId: conversation.id,
          channelId: channel.id,
          senderPsid: senderId,
          senderName: msg.sender?.name,
          message: text,
          attachments: normalizedAttachments,
          sentAt: date,
          direction: direction,
        });

        // ✅ 5. Update conversation (chỉ khi conversation đã tồn tại sẵn, nếu mới tạo thì đã đúng rồi)
        let updatedConversation: any = conversation;
        if (!isNewConversation) {
          updatedConversation = await this.facebookConversationService.updateConversationOnNewMessage({
            conversationId: conversation.id,
            snippet,
            lastMessageAt: date,
            direction,
          });
        }

        // ✅ 6. Phát socket ra group
        const roomId = `channel:${channel.id}`;
        this.notificationGateway.sendToGroup(roomId, newMessage as any, `channel:${channel.id}:new_message`);
        this.notificationGateway.sendToGroup(roomId, updatedConversation, `channel:${channel.id}:conversation_update`);
      });
    });

    return { success: true, message: "Facebook message executed successfully" };
  }
}
