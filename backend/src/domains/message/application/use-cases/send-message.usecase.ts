import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";
import { generateReplySnippet } from "src/common/helper/generate-reply-snippet.helper";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { AttachmentInfo } from "src/domains/facebook-domain/facebook-messages/application/dto/send-facebook-message.dto";
import { SendMessageToFacebookUseCase } from "src/domains/facebook-domain/facebook-messages/application/use-cases/send-message-to-facebook.usecase";
import { User } from "src/domains/users/entities/user.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { Repository } from "typeorm";
import { MessageEntity } from "../../domain/entities/message.entity";
import { MessageService } from "../../message.service";
import { SendMessageDto } from "../dto/send-message.dto";

/**
 * Use case: Gửi tin nhắn
 * Flow:
 * 1. Validate channel access
 * 2. Gửi lên Facebook (FacebookMessageService.sendToFacebook)
 * 3. Lưu messages vào database
 * 4. Update conversation (snippet, lastMessageAt)
 * 5. Emit socket events
 */
@Injectable()
export class SendMessageUseCase {

  constructor(
    private readonly channelsService: ChannelsService,
    private readonly messageService: MessageService,
    private readonly sendMessageToFacebookUseCase: SendMessageToFacebookUseCase,
    private readonly notificationGateway: NotificationGateway,

    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
  ) { }

  async execute(user: User, dto: SendMessageDto): Promise<HttpResult> {
    try {
      const { id: userId } = user;
      const {
        psid,
        message,
        conversationId,
        channelId,
        attachments,
        replyId,
        replyMessageId,
      } = dto;

      // 1. Xác thực user có quyền truy cập channel
      const channel: Channel = await this.channelsService.getById(
        userId,
        channelId,
      );
      const accessToken = channel.accountChannels?.find(
        (ac) => ac.userId === userId,
      )?.accessToken;

      if (!accessToken) {
        return {
          success: false,
          message: "Không tìm thấy quyền truy cập cho channel này",
          errorCode: "UNAUTHORIZED",
          statusCode: 401,
          details: { channelId },
          timestamp: new Date().toISOString(),
        };
      }

      // 1.5. Chạy song song: query reply message và gửi lên Facebook
      const pageId = channel.providerId; // Facebook Page ID
      
      const [repliedMessage, fbResponse] = await Promise.all([
        // Query message để build replyTo (nếu có replyId)
        replyId && replyMessageId
          ? this.messageService.getById(replyId)
          : Promise.resolve(null),
        // Gửi tin nhắn lên Facebook
        this.sendMessageToFacebookUseCase.execute(
          psid,
          message,
          accessToken,
          pageId,
          attachments as AttachmentInfo[] | undefined,
          replyMessageId,
        ),
      ]);

      // Build replyTo object từ repliedMessage (nếu có)
      let replyTo: { id: string; messageId: string; snippet: string } | undefined;
      if (repliedMessage && replyMessageId) {
        const snippet = generateReplySnippet({
          message: repliedMessage.message,
          attachments: repliedMessage.attachments,
        });
        replyTo = {
          id: repliedMessage.id,
          messageId: replyMessageId,
          snippet: snippet,
        };
      }

      const sentAt = new Date();

      // 3. Lưu messages vào database
      const insertedMessages: MessageEntity[] = [];

      // Insert text message (nếu có)
      if (message) {
        const textMsg = await this.messageService.createMessage({
          messageId: fbResponse.message_id,
          conversationId,
          channelId,
          senderPsid: psid,
          senderName: channel.providerName,
          message: message,
          attachments: null,
          sentAt: sentAt,
          fromInternal: true,
          internalUserId: userId,
          direction: "outbound",
          replyTo: replyTo,
        });
        if (textMsg) {
          insertedMessages.push(textMsg);
        }
      }

      // Insert từng attachment message
      if (fbResponse.attachments && fbResponse.attachments.length > 0) {
        for (const attachmentMetadata of fbResponse.attachments) {
          const attachmentMsg = await this.messageService.createMessage({
            messageId: attachmentMetadata.id, // Message ID (mid) của attachment này
            conversationId,
            channelId,
            senderPsid: psid,
            senderName: channel.providerName,
            message: undefined, // Attachment message không có text
            attachments: { data: [attachmentMetadata] }, // Mỗi message chỉ có 1 attachment
            sentAt: sentAt,
            fromInternal: true,
            internalUserId: userId,
            direction: "outbound",
            replyTo: replyTo,
          });
          if (attachmentMsg) {
            insertedMessages.push(attachmentMsg);
          }
        }
      }

      // 4. Cập nhật conversation (snippet, lastMessageAt)
      const conversation = await this.conversationRepo.findOne({
        where: { id: conversationId },
      });

      if (conversation) {
        // Build normalizedAttachments từ attachments metadata để tạo snippet
        const normalizedAttachments =
          fbResponse.attachments && fbResponse.attachments.length > 0
            ? { data: fbResponse.attachments }
            : null;

        const snippet = generateConversationSnippet(
          message || null,
          normalizedAttachments,
          "outbound",
          conversation.userName,
        );

        conversation.snippet = snippet;
        conversation.lastMessageAt = sentAt;
        conversation.isRead = true; // Đánh dấu đã đọc khi gửi tin đi

        const updatedConversation =
          await this.conversationRepo.save(conversation);

        // 5. Phát socket events để clients nhận real-time update
        // Emit từng message đã insert (text message + từng attachment message)
        const roomId = `channel:${channelId}`;
        for (const msg of insertedMessages) {
          this.notificationGateway.sendToGroup(
            roomId,
            `channel:${channelId}:new_message`,
            msg as any,
          );
        }
        this.notificationGateway.sendToGroup(
          roomId,
          `channel:${channelId}:conversation_update`,
          updatedConversation as any,
        );
      }

      return {
        success: true,
        message: "Gửi tin nhắn thành công",
        data: { messageId: fbResponse.message_id },
      };
    } catch (error) {
      // Trả về error format giống exception
      return {
        success: false,
        message: error.message || "Không thể gửi tin nhắn",
        errorCode: error.code || "SEND_MESSAGE_FAILED",
        statusCode: error.status || 500,
        details: error.response?.error || undefined,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
