import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";
import { generateReplySnippet } from "src/common/helper/generate-reply-snippet.helper";
import { GetChannelByIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-id.usecase";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { GetConversationsFromFacebookByPageIdUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/get-conversations-from-facebook-by-page-id.usecase";
import { AttachmentInfo } from "src/domains/facebook-domain/facebook-messages/application/dto/send-facebook-message.dto";
import { SendMessageToFacebookUseCase } from "src/domains/facebook-domain/facebook-messages/application/use-cases/send-message-to-facebook.usecase";
import { User } from "src/domains/users/domain/entities/user.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { Repository } from "typeorm";
import { MessageEntity } from "../../domain/entities/message.entity";
import { NormalizedAttachment } from "../../domain/types/normalized-attachment.type";
import { SendMessageDto } from "../dto/send-message.dto";
import { CreateMessageUseCase } from "./create-message.usecase";
import { GetMessageByIdUseCase } from "./get-message-by-id.usecase";
import { UpdateMessageByMessageIdUseCase } from "./update-message-by-message-id.usecase";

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
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
    private readonly sendMessageToFacebookUseCase: SendMessageToFacebookUseCase,
    private readonly notificationGateway: NotificationGateway,
    private readonly updateMessageByMessageIdUseCase: UpdateMessageByMessageIdUseCase,
    private readonly getMessageByIdUseCase: GetMessageByIdUseCase,
    private readonly createMessageUseCase: CreateMessageUseCase,
    private readonly getConversationsFromFacebookByPageIdUseCase: GetConversationsFromFacebookByPageIdUseCase,

    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,
  ) {}

  async execute(user: User, dto: SendMessageDto): Promise<HttpResult> {
    try {
      const { id: userId } = user;
      const {
        psid,
        message,
        channelId,
        attachments,
        replyId,
        replyMessageId,
        commentId,
      } = dto;

      // 1. Xác thực user có quyền truy cập channel
      const channel: Channel = await this.getChannelByIdUseCase.execute(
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

      // 1.5. Chạy song song: query reply message, tìm inbox conversation và gửi lên Facebook
      const pageId = channel.providerId; // Facebook Page ID

      const [
        repliedMessage,
        inboxConversation,
        commentConversation,
        fbResponse,
      ] = await Promise.all([
        // Query message để build replyTo (nếu có replyId)
        replyId && replyMessageId
          ? this.getMessageByIdUseCase.execute(replyId)
          : Promise.resolve(null),
        // Tìm conversation: hoặc theo conversationId + channelId, hoặc theo psid + type inbox
        this.conversationRepo.findOne({
          where: {
            psid,
            conversationType: "inbox",
            channelId,
          },
        }),
        // Tìm conversation comment để lấy userName (chỉ khi có commentId)
        commentId
          ? this.conversationRepo.findOne({
              where: { psid, conversationType: "comment", channelId },
            })
          : Promise.resolve(null),
        // Gửi tin nhắn lên Facebook
        this.sendMessageToFacebookUseCase.execute({
          psid,
          message,
          accessToken,
          pageId,
          attachments: attachments as AttachmentInfo[] | undefined,
          replyMessageId,
          commentId,
        }),
      ]);

      // Build replyTo object từ repliedMessage (nếu có)
      const replyTo = this.buildReplyTo(repliedMessage, replyMessageId);
      const sentAt = new Date();

      // Lấy userName từ comment conversation (nếu có) thay vì dùng channel.providerName
      const userName = commentConversation?.userName;

      // Nếu có commentId, cần tìm hoặc tạo inbox conversation cho private reply
      let conversation: ConversationEntity | null = inboxConversation;
      if (commentId) {
        // Nếu chưa có, sync từ Facebook và tạo mới (lấy thread_id từ Facebook)
        if (!conversation && fbResponse.message_id) {
          conversation = await this.createInboxConversation(
            psid,
            channelId,
            userName,
            fbResponse.message_id,
            accessToken,
          );
        }

        if (!conversation) {
          throw new Error(
            "Không thể tìm thấy hoặc tạo conversation cho private reply",
          );
        }
      }

      // Nếu sau 2 bước trên vẫn không có conversation, throw exception
      if (!conversation) {
        throw new Error("Không thể tìm thấy hoặc tạo conversation hợp lệ");
      }

      // 3. Lưu messages vào database
      const insertedMessages = await this.saveMessages(
        fbResponse,
        message,
        conversation.id,
        channelId,
        psid,
        channel.providerName, // Dùng providerName từ channel vì case này là do mình đang send message outbound
        userId,
        sentAt,
        replyTo,
      );

      // 4. Nếu là comment (có commentId), update canReply = false cho comment gốc
      if (commentId) {
        await this.updateCommentCanReply(commentId);
      }

      // 5. Cập nhật conversation
      const updatedConversation = await this.updateConversation(
        conversation,
        message,
        fbResponse.attachments,
        sentAt,
      );

      // 6. Emit socket events để clients nhận real-time update
      this.emitSocketEvents(channelId, insertedMessages, updatedConversation);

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

  /**
   * Sync conversation từ Facebook và tạo inbox conversation cho private reply
   * Tối ưu: chỉ find 1 lần, nếu không có thì sync từ Facebook và tạo entity trực tiếp
   */
  private async createInboxConversation(
    psid: string,
    channelId: string,
    userName: string | undefined,
    mid: string,
    accessToken: string,
  ): Promise<ConversationEntity | null> {
    try {
      // Gọi Facebook API để lấy thread_id từ mid
      const conversationData =
        await this.getConversationsFromFacebookByPageIdUseCase.execute({
          accessToken,
          mid,
        });

      const conversationId = conversationData?.id;
      const finalUserName = userName || conversationData?.senders?.[0]?.name;

      // Tìm conversation 1 lần duy nhất
      let conversation = await this.conversationRepo.findOne({
        where: { conversationId, channelId },
      });

      if (!conversation) {
        // Nếu không có, tạo entity mới trực tiếp từ data Facebook
        conversation = this.conversationRepo.create({
          conversationId,
          psid,
          channelId,
          userName: finalUserName,
          conversationType: "inbox",
          direction: "outbound",
          unreadCount: conversationData?.unread_count || 0,
          lastMessageAt: conversationData?.updated_time
            ? new Date(conversationData.updated_time)
            : new Date(),
          snippet: "",
          isRead: true,
        });

        // Save và giữ entity để reuse
        conversation = await this.conversationRepo.save(conversation);
      } else {
        // Nếu đã có, update một số field nếu cần
        if (!conversation.userName && finalUserName) {
          conversation.userName = finalUserName;
          await this.conversationRepo.save(conversation);
        }
      }

      return conversation;
    } catch (error) {
      console.error(
        `Failed to sync and create inbox conversation: ${error.message}`,
        error,
      );
      // Fallback: tạo với inboxConversationId
      const inboxConversationId = `temp_${psid}`;
      let conversation = await this.conversationRepo.findOne({
        where: {
          conversationId: inboxConversationId,
          channelId,
        },
      });

      if (!conversation) {
        conversation = this.conversationRepo.create({
          conversationId: inboxConversationId,
          psid,
          channelId,
          userName,
          conversationType: "inbox",
          direction: "outbound",
          unreadCount: 0,
          lastMessageAt: new Date(),
          snippet: "",
          isRead: true,
        });
        conversation = await this.conversationRepo.save(conversation);
      }

      return conversation;
    }
  }

  /**
   * Cập nhật conversation (snippet, lastMessageAt)
   */
  private async updateConversation(
    conversation: ConversationEntity,
    message: string | undefined,
    attachments: any[] | undefined,
    sentAt: Date,
  ): Promise<ConversationEntity> {
    // Build normalizedAttachments từ attachments metadata để tạo snippet
    const normalizedAttachments =
      attachments && attachments.length > 0 ? { data: attachments } : null;

    const snippet = generateConversationSnippet(
      message || null,
      normalizedAttachments,
      "outbound",
      conversation.userName,
    );

    conversation.snippet = snippet;
    conversation.lastMessageAt = sentAt;
    conversation.isRead = true; // Đánh dấu đã đọc khi gửi tin đi

    return await this.conversationRepo.save(conversation);
  }

  /**
   * Lưu messages vào database (text message và attachment messages)
   */
  private async saveMessages(
    fbResponse: {
      message_id: string;
      attachments?: NormalizedAttachment[];
    },
    message: string | undefined,
    conversationId: string,
    channelId: string,
    psid: string,
    senderName: string,
    userId: string,
    sentAt: Date,
    replyTo?: { id: string; messageId: string; snippet: string },
  ): Promise<MessageEntity[]> {
    const insertedMessages: MessageEntity[] = [];

    // Insert text message (nếu có)
    if (message) {
      const textMsg = await this.createMessageUseCase.execute({
        messageId: fbResponse.message_id,
        conversationId,
        channelId,
        senderPsid: psid,
        senderName: senderName,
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
        const attachmentMsg = await this.createMessageUseCase.execute({
          messageId: attachmentMetadata.id, // Message ID (mid) của attachment này
          conversationId,
          channelId,
          senderPsid: psid,
          senderName: senderName,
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

    return insertedMessages;
  }

  /**
   * Cập nhật canReply = false cho comment gốc khi đã gửi private reply
   */
  private async updateCommentCanReply(commentId: string): Promise<void> {
    try {
      await this.updateMessageByMessageIdUseCase.execute(commentId, {
        canReply: false,
      });
    } catch (error) {
      // Log error nhưng không throw để không ảnh hưởng đến flow chính
      console.error(
        `Failed to update canReply for comment ${commentId}:`,
        error,
      );
    }
  }

  /**
   * Build replyTo object từ repliedMessage
   */
  private buildReplyTo(
    repliedMessage: MessageEntity | null,
    replyMessageId: string | undefined,
  ): { id: string; messageId: string; snippet: string } | undefined {
    if (!repliedMessage || !replyMessageId) {
      return undefined;
    }

    const snippet = generateReplySnippet({
      message: repliedMessage.message,
      attachments: repliedMessage.attachments,
    });

    return {
      id: repliedMessage.id,
      messageId: replyMessageId,
      snippet: snippet,
    };
  }

  /**
   * Emit socket events cho messages và conversation update
   */
  private emitSocketEvents(
    channelId: string,
    insertedMessages: MessageEntity[],
    updatedConversation: ConversationEntity,
  ): void {
    const roomId = `channel:${channelId}`;

    // Emit từng message đã insert (text message + từng attachment message)
    for (const msg of insertedMessages) {
      this.notificationGateway.sendToGroup(
        roomId,
        `channel:${channelId}:new_message`,
        msg as any,
      );
    }

    // Emit conversation update
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:conversation_update`,
      updatedConversation as any,
    );
  }
}
