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
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";

@Injectable()
export class FacebookMessageExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookMessageExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_MESSAGE;

  constructor(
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

    // Duyệt qua tất cả entry và messaging events
    for (const entry of payload?.entry || []) {
      for (const msg of entry?.messaging || []) {
        try {
          const senderId = msg.sender?.id;
          const recipientId = msg.recipient?.id;

          // STEP 1: Xác định direction và tìm channel
          // - Nếu recipientId match với channel -> inbound (user gửi đến page)
          // - Nếu senderId match với channel -> outbound (page gửi đến user)
          let direction: "inbound" | "outbound" = "inbound";
          let channel: Channel | undefined;

          // Thử tìm channel bằng recipientId (giả định inbound)
          try {
            channel = await this.channelsService.getByProviderId(
              recipientId,
              ChannelProviderEnum.FACEBOOK,
            );
          } catch {
            // Nếu không tìm thấy, thử tìm bằng senderId (outbound)
            try {
              direction = "outbound";
              channel = await this.channelsService.getByProviderId(
                senderId,
                ChannelProviderEnum.FACEBOOK,
              );
            } catch {
              // Nếu không tìm thấy, skip message này
              this.logger.warn(
                `Channel not found for senderId=${senderId} or recipientId=${recipientId}`,
              );
              processedCount.skipped++;
              continue;
            }
          }

          // Channel không tồn tại -> skip message này
          if (!channel) {
            this.logger.warn("Channel is undefined after lookup");
            processedCount.skipped++;
            continue;
          }

          // Lấy accessToken còn hạn từ accountChannels
          const accessToken = channel.accountChannels?.find(
            (u: any) => u.expiresAt && new Date(u.expiresAt) > new Date(),
          )?.accessToken;
          if (!accessToken) {
            this.logger.warn(`No valid access token for channel ${channel.id}`);
            processedCount.skipped++;
            continue;
          }

          // Extract message data từ webhook payload
          const text = msg.message?.text;
          const mid = msg.message?.mid;
          const timestamp = msg.timestamp;
          const date = new Date(timestamp);

          // Xác định PSID (user) và PageID dựa trên direction
          const psid = direction === "inbound" ? senderId : recipientId;
          const pageId = direction === "inbound" ? recipientId : senderId;

          // STEP 2: Kiểm tra conversation có tồn tại trong DB chưa
          let conversation =
            await this.facebookConversationService.getByPsid(psid);
          let userName: string | undefined = undefined;

          // STEP 3: Xử lý conversation chưa tồn tại (tin nhắn đầu tiên)
          if (!conversation) {
            // Lấy thông tin conversation từ Facebook Graph API
            const fbConv =
              await this.facebookConversationService.getConversationsFromFacebookByPageId(
                pageId,
                accessToken,
                psid,
              );

            if (fbConv) {
              // Extract userName từ participants hoặc senders
              // userName là tên user (khách hàng) trong conversation
              const participants = fbConv.participants?.data || [];
              const senders = fbConv.senders?.data || [];

              const userParticipant =
                participants.find((p: any) => p.id === psid) ||
                participants.find((p: any) => p.id !== pageId);

              userName =
                userParticipant?.name ||
                senders.find((s: any) => s.id === psid)?.name ||
                undefined;

              // Tạo conversation mới trong DB
              await this.facebookConversationService.upsertConversation({
                conversationId: fbConv.id,
                psid: psid,
                userName: userName,
                snippet: "",
                unreadCount: 0,
                lastMessageAt: date,
                channelId: channel.id,
              });

              // Lấy lại conversation vừa tạo từ DB
              conversation =
                await this.facebookConversationService.getByPsid(psid);

              if (conversation) {
                // SYNC toàn bộ lịch sử messages cho conversation mới
                // Đảm bảo các tin nhắn cũ được đồng bộ vào DB
                const { synced, lastMessage } =
                  await this.facebookMessageService.syncConversationMessagesInternal(
                    conversation,
                    fbConv.id,
                    accessToken,
                  );

                // Update conversation với thông tin từ lastMessage đã sync
                if (lastMessage) {
                  const snippet = generateConversationSnippet(
                    lastMessage.message,
                    lastMessage.normalizedAttachments,
                    lastMessage.direction,
                    userName,
                  );

                  // Count unreadCount từ các message inbound đã sync
                  const inboundCount = synced > 0 ? 1 : 0;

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

                // Gửi socket notification về conversation đã sync xong
                const roomId = `channel:${channel.id}`;
                this.notificationGateway.sendToGroup(
                  roomId,
                  { conversationId: conversation.id, syncedCount: synced } as any,
                  `channel:${channel.id}:conversation_synced`,
                );

                // Continue ngay vì đã sync toàn bộ messages rồi
                // Không cần xử lý tin nhắn hiện tại nữa (đã có trong sync)
                processedCount.success++;
                continue;
              }
            } else {
              // Facebook chưa sync kịp conversation -> skip
              this.logger.warn(
                `Facebook conversation not found for PSID ${psid}`,
              );
              processedCount.skipped++;
              continue;
            }
          } else {
            // Conversation đã tồn tại -> lấy userName từ DB
            userName = conversation.userName || undefined;
          }

          // Conversation không tồn tại (lỗi bất thường) -> skip
          if (!conversation) {
            this.logger.warn(`Conversation still not found after sync for PSID ${psid}`);
            processedCount.skipped++;
            continue;
          }

          // STEP 4: Fetch message từ Facebook API để có đầy đủ thông tin
          // Luôn call API để lấy senderName chính xác (không dựa vào webhook)
          // senderName từ fbMessage.from.name là người thực sự gửi tin (user hoặc page admin)
          let senderName: string | undefined = undefined;
          let normalizedAttachments: any = undefined;

          if (accessToken) {
            try {
              // Call Facebook Graph API lấy chi tiết message
              const fbMessage =
                await this.facebookMessageService.getMessageFromFacebook(
                  mid,
                  accessToken,
                );

              // Extract senderName từ Facebook message
              // Đây là tên người thực sự gửi tin nhắn (chính xác hơn webhook)
              senderName = fbMessage.from?.name || undefined;

              // Normalize attachments (images, files, videos, audio)
              if (fbMessage.attachments) {
                normalizedAttachments =
                  this.facebookMessageService.normalizeFacebookAttachments(
                    fbMessage.attachments,
                  );
              }

              // Xử lý sticker riêng (Facebook trả về ở field riêng)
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
            } catch (error) {
              this.logger.error('Failed to fetch message from Facebook:', error);
              // Fallback sang webhook data nếu API call thất bại
              senderName = msg.sender?.name;
            }
          } else {
            // Fallback nếu không có accessToken (trường hợp bất thường)
            senderName = msg.sender?.name;
          }

          // STEP 5: Lưu message mới vào DB
          const newMessage = await this.facebookMessageService.createMessage({
            messageId: `${mid}`,
            conversationId: conversation.id,
            channelId: channel.id,
            senderPsid: senderId,
            senderName: senderName, // Tên người gửi từ Facebook API
            message: text,
            attachments: normalizedAttachments,
            sentAt: date,
            direction: direction,
          });

          // STEP 6: Tính snippet mới cho conversation
          // Snippet hiển thị preview tin nhắn cuối cùng trong danh sách conversation
          const snippet = generateConversationSnippet(
            text,
            normalizedAttachments,
            direction,
            userName,
          );

          // STEP 7: Update conversation với tin nhắn mới
          // Cập nhật snippet, lastMessageAt, và tăng unreadCount nếu là inbound
          const updatedConversation =
            await this.facebookConversationService.updateConversationOnNewMessage(
              {
                conversationId: conversation.id,
                snippet,
                lastMessageAt: date,
                direction,
              },
            );

          // STEP 8: Broadcast socket events cho clients đang lắng nghe
          // Gửi đến tất cả clients đã join room của channel này
          const roomId = `channel:${channel.id}`;

          // Event 1: new_message - Tin nhắn mới để hiển thị trong chat
          this.notificationGateway.sendToGroup(
            roomId,
            newMessage as any,
            `channel:${channel.id}:new_message`,
          );

          // Event 2: conversation_update - Cập nhật conversation list
          this.notificationGateway.sendToGroup(
            roomId,
            updatedConversation as any,
            `channel:${channel.id}:conversation_update`,
          );

          processedCount.success++;
        } catch (error) {
          this.logger.error(
            `Failed to process message: ${error.message}`,
          );
          processedCount.failed++;
        }
      }
    }

    this.logger.log(
      `Message processed: ${processedCount.success} success, ${processedCount.skipped} skipped, ${processedCount.failed} failed`,
    );

    return {
      success: true,
      message: `Processed ${processedCount.success}/${processedCount.success + processedCount.failed + processedCount.skipped} messages`,
    };
  }
}
