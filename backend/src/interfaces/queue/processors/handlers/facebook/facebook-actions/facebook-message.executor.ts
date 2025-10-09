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
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";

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
    if (objectType !== "page")
      return { success: false, message: "Invalid object type" };

    payload?.entry?.forEach(async (entry: any) => {
      entry?.messaging?.forEach(async (msg: any) => {
        const senderId = msg.sender?.id;
        const recipientId = msg.recipient?.id;

        // 🔹 Xác định hướng tin nhắn
        let direction: "inbound" | "outbound" = "inbound";
        let channel: Channel | undefined;

        // 🔹 Tìm channel theo pageId
        try {
          channel = await this.channelsService.getByProviderId(
            recipientId,
            ChannelProviderEnum.FACEBOOK,
          );
        } catch {
          if (!channel) {
            direction = "outbound";
            channel = await this.channelsService.getByProviderId(
              senderId,
              ChannelProviderEnum.FACEBOOK,
            );
          }
        }

        if (!channel) return { success: false, message: "Channel not found" };

        const accessToken = channel.accountChannels?.find(
          (u: any) => u.expiresAt && new Date(u.expiresAt) > new Date(),
        )?.accessToken;
        if (!accessToken) return;

        const text = msg.message?.text;
        const mid = msg.message?.mid;
        const timestamp = msg.timestamp;
        const date = new Date(timestamp);

        const psid = direction === "inbound" ? senderId : recipientId;
        const pageId = direction === "inbound" ? recipientId : senderId;

        // ✅ 1. Kiểm tra conversation trong DB trước
        let conversation =
          await this.facebookConversationService.getByPsid(psid);
        let userName: string | undefined = undefined;

        // ✅ 2. Nếu chưa có conversation → Tạo conversation VÀ SYNC toàn bộ messages
        if (!conversation) {
          const fbConv =
            await this.facebookConversationService.getConversationsFromFacebookByPageId(
              pageId,
              accessToken,
              psid,
            );

          if (fbConv) {
            // 🔹 Lấy userName từ participants hoặc senders
            const participants = fbConv.participants?.data || [];
            const senders = fbConv.senders?.data || [];

            const userParticipant =
              participants.find((p: any) => p.id === psid) ||
              participants.find((p: any) => p.id !== pageId);

            userName =
              userParticipant?.name ||
              senders.find((s: any) => s.id === psid)?.name ||
              undefined;

            // 🔹 Tạo conversation mới
            await this.facebookConversationService.upsertConversation({
              conversationId: fbConv.id,
              psid: psid,
              userName: userName,
              snippet: "",
              unreadCount: 0,
              lastMessageAt: date,
              channelId: channel.id,
            });

            // 🔁 Lấy lại conversation từ DB
            conversation =
              await this.facebookConversationService.getByPsid(psid);

            if (conversation) {
              // 🔄 SYNC toàn bộ messages cho conversation mới
              const { synced, lastMessage } =
                await this.facebookMessageService.syncConversationMessagesInternal(
                  conversation,
                  fbConv.id,
                  accessToken,
                );

              // Update snippet từ lastMessage đã sync
              if (lastMessage) {
                const snippet = generateConversationSnippet(
                  lastMessage.message,
                  lastMessage.normalizedAttachments,
                  lastMessage.direction,
                  userName,
                );

                // Count unreadCount từ các message inbound đã sync
                const inboundCount = synced > 0 ? 1 : 0; // Simplified, có thể tính chính xác hơn nếu cần

                await this.facebookConversationService.upsertConversation({
                  conversationId: fbConv.id,
                  psid: psid,
                  userName: userName,
                  snippet: snippet,
                  unreadCount:
                    lastMessage.direction === "inbound" ? inboundCount : 0,
                  lastMessageAt: new Date(lastMessage.created_time),
                  channelId: channel.id,
                });
              }

              // Gửi notification cho conversation đã sync
              const roomId = `channel:${channel.id}`;
              this.notificationGateway.sendToGroup(
                roomId,
                { conversationId: conversation.id, syncedCount: synced } as any,
                `channel:${channel.id}:conversation_synced`,
              );

              // Return ngay vì đã sync hết rồi
              return;
            }
          } else {
            // Trường hợp FB chưa sync kịp
            return;
          }
        } else {
          // Nếu conversation đã tồn tại, lấy userName từ DB
          userName = conversation.userName || undefined;
        }

        if (!conversation) return;

        // ✅ 3. Xử lý message realtime (conversation đã tồn tại)
        // Xử lý attachments nếu có
        let normalizedAttachments: any = undefined;
        if (msg.message?.attachments && accessToken) {
          const fbMessage =
            await this.facebookMessageService.getMessageFromFacebook(
              mid,
              accessToken,
            );
          normalizedAttachments = fbMessage.attachments
            ? this.facebookMessageService.normalizeFacebookAttachments(
                fbMessage.attachments,
              )
            : undefined;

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
        }

        // ✅ 4. Lưu message vào DB
        const newMessage = await this.facebookMessageService.createMessage({
          messageId: `${mid}`,
          conversationId: conversation.id,
          channelId: channel.id,
          senderPsid: senderId,
          senderName: msg.sender?.name,
          message: text,
          attachments: normalizedAttachments,
          sentAt: date,
          direction: direction,
        });

        // ✅ 5. Tính snippet sau khi đã có đầy đủ thông tin (text + attachments)
        const snippet = generateConversationSnippet(
          text,
          normalizedAttachments,
          direction,
          userName,
        );

        // ✅ 6. Update conversation với snippet và unreadCount
        const updatedConversation =
          await this.facebookConversationService.updateConversationOnNewMessage(
            {
              conversationId: conversation.id,
              snippet,
              lastMessageAt: date,
              direction,
            },
          );

        // ✅ 7. Phát socket ra group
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
      });
    });

    return { success: true, message: "Facebook message executed successfully" };
  }
}
