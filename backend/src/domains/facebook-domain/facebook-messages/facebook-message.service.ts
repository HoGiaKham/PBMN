import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import FormData from "form-data";
import { firstValueFrom } from "rxjs";
import {
  FacebookAttachmentUploadFailedException,
  FacebookMessageSendFailedException,
  ResourceNotFoundException,
  throwFacebookException,
  ValidationException
} from "src/common/exceptions";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { User } from "src/domains/users/entities/user.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_MESSAGE_FIELDS,
  FACEBOOK_MESSAGES_ENDPOINT,
  FACEBOOK_SEND_MESSAGE_ENDPOINT,
} from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import { FacebookConversationEntity } from "../facebook-conversations/entities/facebook-conversation.entity";
import { FacebookConversationService } from "../facebook-conversations/facebook-conversation.service";
import { SendFacebookMessageDto } from "./dto/send-facebook-message.dto";
import { FacebookMessageEntity } from "./entities/facebook-message.entity";
import { NormalizedAttachment } from "./types/normalized-attachment.type";

/**
 * Service xử lý tin nhắn Facebook Messenger
 * Quản lý: gửi/nhận tin nhắn, đồng bộ, upload attachments
 */
@Injectable()
export class FacebookMessageService {
  private readonly logger = new Logger(FacebookMessageService.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly channelsService: ChannelsService,
    private readonly notificationGateway: NotificationGateway,
    private readonly conversationService: FacebookConversationService,

    @InjectRepository(FacebookMessageEntity)
    private readonly messageRepo: Repository<FacebookMessageEntity>,

    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
  ) { }

  /**
   * Lấy danh sách tin nhắn theo conversation ID
   * Sắp xếp theo thời gian gửi (cũ → mới)
   */
  async getMessagesByConversation(conversationId: number) {
    return this.messageRepo
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select([
        "message",
        "user.id",
        "user.username",
        "user.fullName",
      ])
      .where("message.conversationId = :conversationId", { conversationId })
      .orderBy("message.sentAt", "ASC")
      .getMany();
  }

  /**
   * Tìm tin nhắn theo Facebook message ID
   */
  async getByMessageId(messageId: string) {
    return this.messageRepo.findOne({ where: { messageId } });
  }

  /**
   * Tạo hoặc cập nhật tin nhắn (upsert)
   * 
   * Sử dụng upsert để tránh race condition khi Facebook gửi duplicate webhooks
   * - Nếu messageId đã tồn tại → skip update (message không thay đổi)
   * - Nếu messageId chưa tồn tại → insert mới
   * 
   * @param data - Thông tin message cần lưu
   * @returns Message entity đã lưu
   */
  async createMessage(data: Partial<FacebookMessageEntity>) {
    // MySQL: INSERT ... ON DUPLICATE KEY UPDATE
    // Atomic operation - 1 query duy nhất, fastest, no race condition
    // Trade-off: Cần update query khi entity thay đổi
    const query = `
      INSERT INTO facebook_message (
        messageId, conversationId, channelId, senderPsid, senderName,
        message, attachments, sentAt, direction, fromInternal, internalUserId, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        message = VALUES(message),
        attachments = VALUES(attachments),
        sentAt = VALUES(sentAt),
        direction = VALUES(direction),
        senderPsid = VALUES(senderPsid),
        senderName = VALUES(senderName)
    `;

    const params = [
      data.messageId,
      data.conversationId,
      data.channelId,
      data.senderPsid,
      data.senderName || null,
      data.message || null,
      data.attachments ? JSON.stringify(data.attachments) : null,
      data.sentAt,
      data.direction,
      data.fromInternal || false,
      data.internalUserId || null,
    ];

    await this.messageRepo.query(query, params);

    // Lấy lại message đã lưu để return
    return this.messageRepo
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select([
        "message",
        "user.id",
        "user.username",
        "user.fullName",
      ])
      .where("message.messageId = :messageId", { messageId: data.messageId })
      .getOne();
  }

  /**
   * Xóa tin nhắn theo ID
   */
  async deleteMessage(id: number) {
    return this.messageRepo.delete(id);
  }

  /**
   * Lấy thông tin đầy đủ của message từ Facebook API
   * Sử dụng để lấy attachment details sau khi gửi
   */
  async getMessageFromFacebook(messageId: string, accessToken: string) {
    try {
      const params: Record<string, string | number | string[] | undefined> = {
        access_token: accessToken,
        // Lấy đầy đủ thông tin message từ Facebook
        // - from: thông tin người gửi (id, name) - QUAN TRỌNG cho senderName
        // - to: thông tin người nhận
        // - message: nội dung text
        // - created_time: timestamp tạo message
        // - sticker: sticker nếu có
        // - attachments: files, images, videos, audio
        fields: "id,from,to,message,created_time,sticker,attachments",
      };

      const { data } = await this.httpService.axiosRef.get<any>(
        `${FACEBOOK_GRAPH_API_URL}/${messageId}`,
        {
          params,
          headers: { "Cache-Control": "no-store" },
        },
      );

      return data;
    } catch (error) {
      this.logger.error(`Failed to get message ${messageId} from Facebook`, error.stack);
      throwFacebookException(error, "Không thể lấy thông tin tin nhắn từ Facebook");
    }
  }

  /**
   * Đồng bộ messages từ Facebook cho một conversation
   * Flow:
   * 1. Lấy toàn bộ messages từ Facebook API (pagination với cursor)
   * 2. Lọc bỏ messages đã tồn tại trong DB
   * 3. Normalize attachments (image_data, video_data, file_url, template...)
   * 4. Xử lý sticker riêng (nếu có)
   * 5. Xác định direction (inbound/outbound)
   * 6. Lưu vào DB
   * 
   * Method này có thể tái sử dụng ở nhiều nơi (sync manual, webhook, background job...)
   */
  async syncConversationMessagesInternal(
    conversation: FacebookConversationEntity,
    fbConversationId: string,
    accessToken: string,
  ): Promise<{ synced: number; lastMessage: any }> {
    const messages: any[] = [];
    let beforeCursor: string | undefined = undefined;
    let hasNext = true;

    // 1. Lấy toàn bộ messages từ Facebook với pagination
    while (hasNext) {
      try {
        const url = FACEBOOK_MESSAGES_ENDPOINT(fbConversationId);
        const params: Record<string, any> = {
          access_token: accessToken,
          fields: FACEBOOK_MESSAGE_FIELDS,
          limit: FACEBOOK_DEFAULT_LIMIT,
        };

        if (beforeCursor) {
          params.before = beforeCursor;
        }

        const response = await firstValueFrom(
          this.httpService.get(url, { params }),
        );
        const data = response.data;

        if (data?.data?.length) {
          messages.push(...data.data);
          beforeCursor = data.paging?.cursors?.before;
          hasNext = !!beforeCursor;
        } else {
          hasNext = false;
        }
      } catch (error) {
        this.logger.warn(`Failed to fetch messages page: ${error.message}`);
        hasNext = false;
      }
    }

    // 2. Lưu từng message vào DB (sử dụng upsert để tránh duplicate)
    let synced = 0;
    let lastMessage: any = null;

    for (const msg of messages) {
      try {
        // Xử lý attachments
        let normalizedAttachments = msg.attachments
          ? this.normalizeFacebookAttachments(msg.attachments)
          : undefined;

        // Xử lý sticker
        if (msg.sticker) {
          if (!normalizedAttachments) {
            normalizedAttachments = { data: [] };
          }
          normalizedAttachments.data.push({
            id: `sticker_${msg.id}`,
            type: "sticker",
            size: null,
            url:
              typeof msg.sticker === "string" ? msg.sticker : msg.sticker.url,
            mimeType: "image/png",
            name: null,
          });
        }

        // Xác định direction
        const direction =
          msg.from?.id === conversation.psid ? "inbound" : "outbound";

        // Lưu message (upsert - tự động handle duplicate)
        await this.createMessage({
          messageId: msg.id,
          conversationId: conversation.id,
          channelId: conversation.channelId,
          senderPsid: msg.from?.id,
          senderName: msg.from?.name,
          message: msg.message,
          attachments: normalizedAttachments || null,
          sentAt: new Date(msg.created_time),
          fromInternal: false,
          direction: direction,
        });

        // Lưu message cuối cùng để return
        lastMessage = {
          ...msg,
          normalizedAttachments,
          direction,
        };

        synced++;
      } catch (error) {
        this.logger.warn(`Failed to sync message ${msg.id}: ${error.message}`);
      }
    }

    return { synced, lastMessage };
  }

  /**
   * Đồng bộ messages từ Facebook (API endpoint public cho user)
   * Wrapper cho syncConversationMessagesInternal với auth check
   */
  async syncMessagesFromFacebook(
    userId: number,
    conversationId: number,
  ): Promise<HttpResult> {
    const conv = await this.conversationRepo.findOne({
      where: { id: conversationId },
      relations: ["channel"],
    });

    if (!conv) {
      throw new ResourceNotFoundException("Conversation", conversationId);
    }

    const pageAccessToken =
      await this.channelsService.getAccessTokenForUserChannel(
        userId,
        conv.channelId,
      );

    // Tái sử dụng method sync internal
    const { synced } = await this.syncConversationMessagesInternal(
      conv,
      conv.conversationId,
      pageAccessToken,
    );

    return {
      success: true,
      data: { synced },
      message: "Tất cả tin nhắn đã được đồng bộ thành công",
    };
  }

  /**
  * Gửi tin nhắn Facebook từ hệ thống
  * Flow: Upload attachments → Gửi qua Facebook API → Lấy attachment details → Lưu DB → Emit socket
  */
  async handleSendMessage(user: User, dto: SendFacebookMessageDto): Promise<HttpResult> {
    try {
      const { id: userId, username } = user;
      const { psid, message, conversationId, channelId, attachments } = dto;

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

      // 2. Gửi tin nhắn (và attachments) tới Facebook
      const fbResponse = await this.sendToFacebook(
        psid,
        message,
        accessToken,
        attachments,
      );

      const sentAt = new Date();

      // 3. Lấy thông tin đầy đủ của attachments từ Facebook (url, type, size...)
      let normalizedAttachments: { data: NormalizedAttachment[] } | null = null;
      if (attachments && attachments.length > 0 && fbResponse.attachment_message_ids) {
        try {
          const allAttachments: NormalizedAttachment[] = [];

          // Mỗi attachment tạo 1 message riêng → lấy từng message để có attachment details
          for (const msgId of fbResponse.attachment_message_ids) {
            const messageData = await this.getMessageFromFacebook(
              msgId,
              accessToken,
            );

            if (messageData?.attachments) {
              const normalized = this.normalizeFacebookAttachments(
                messageData.attachments,
              );
              if (normalized?.data) {
                allAttachments.push(...normalized.data);
              }
            }
          }

          if (allAttachments.length > 0) {
            normalizedAttachments = { data: allAttachments };
          }
        } catch (error) {
          this.logger.warn(
            `Failed to fetch attachment details from Facebook: ${error.message}`,
          );
          // Fallback: lưu với thông tin tối thiểu
          normalizedAttachments = {
            data: attachments.map((att) => ({
              id: att.id,
              type: att.type,
              url: null,
              size: null,
              mimeType: null,
              name: null,
            })),
          };
        }
      }

      // 4. Lưu tin nhắn vào database (upsert - tự động handle duplicate nếu có)
      const newMsg = await this.createMessage({
        messageId: fbResponse.message_id,
        conversationId,
        channelId,
        senderPsid: psid,
        senderName: username,
        message: message || undefined,
        attachments: normalizedAttachments,
        sentAt: sentAt,
        fromInternal: true,
        internalUserId: userId,
        direction: "outbound",
      });

      // 5. Cập nhật conversation (snippet, lastMessageAt)
      const conversation = await this.conversationRepo.findOne({
        where: { id: conversationId },
      });

      if (conversation) {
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

        // 6. Phát socket events để clients nhận real-time update
        const roomId = `channel:${channelId}`;
        this.notificationGateway.sendToGroup(
          roomId,
          `channel:${channelId}:new_message`,
          newMsg as any,
        );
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

  /**
   * Upload attachment lên Facebook, nhận attachment_id và type
   * 
   * Sử dụng Facebook Attachment Upload API
   * Flow:
   * 1. Xác định type từ mimetype (image/video/audio/file)
   * 2. Upload với FormData (multipart/form-data)
   * 3. Set is_reusable=true để có thể gửi lại attachment này nhiều lần
   * 4. Return attachment_id + type để dùng khi gửi message
   * 
   * Endpoint: POST /{pageId}/message_attachments
   */
  async uploadAttachmentToFacebook(
    file: Express.Multer.File,
    pageId: string,
    accessToken: string,
  ): Promise<{ id: string; type: "image" | "video" | "audio" | "file" | "template" }> {
    const form = new FormData();

    // Xác định type dựa vào mime type
    let attachmentType: "image" | "video" | "audio" | "file" | "template" = "file";
    if (file.mimetype.startsWith("image/")) {
      attachmentType = "image";
    } else if (file.mimetype.startsWith("video/")) {
      attachmentType = "video";
    } else if (file.mimetype.startsWith("audio/")) {
      attachmentType = "audio";
    }

    form.append("message", JSON.stringify({
      attachment: {
        type: attachmentType,
        payload: {
          is_reusable: true,
        },
      },
    }));
    form.append("filedata", file.buffer, {
      filename: file.originalname,
      contentType: file.mimetype,
    });

    const url = `${FACEBOOK_GRAPH_API_URL}/${pageId}/message_attachments`;

    try {
      const response = await firstValueFrom(
        this.httpService.post(url, form, {
          params: { access_token: accessToken },
          headers: form.getHeaders(),
        }),
      );

      return {
        id: response.data.attachment_id,
        type: attachmentType,
      };
    } catch (error) {
      this.logger.error(
        `Failed to upload attachment: ${file.originalname}`,
        error.stack,
      );

      const fbError = error?.response?.data?.error;
      throw new FacebookAttachmentUploadFailedException(
        fbError?.message || error.message || "Unknown error",
        file.originalname,
        fbError,
      );
    }
  }

  /**
   * Gửi tin nhắn qua Facebook Send API
   * 
   * Facebook giới hạn: 1 attachment per message
   * → Nếu có nhiều attachments, gửi riêng lẻ từng attachment
   * 
   * Flow:
   * 1. Gửi text message (nếu có)
   * 2. Gửi từng attachment riêng với ĐÚNG TYPE (image/video/audio/file)
   * 3. Return mainMessageId (của text hoặc attachment đầu tiên) + tất cả attachment message IDs
   * 
   * @returns { message_id: string, attachment_message_ids?: string[] }
   */
  private async sendToFacebook(
    psid: string,
    message: string | undefined,
    accessToken: string,
    attachments?: Array<{ id: string; type: string }>,
  ) {
    const params = { access_token: accessToken };

    // Nếu có attachments, gửi từng attachment riêng lẻ
    if (attachments && attachments.length > 0) {
      try {
        let mainMessageId: string | undefined;
        const attachmentMessageIds: string[] = [];

        // Gửi text message trước (nếu có)
        if (message) {
          const textResponse = await firstValueFrom(
            this.httpService.post(
              FACEBOOK_SEND_MESSAGE_ENDPOINT,
              {
                recipient: { id: psid },
                message: { text: message },
              },
              { params },
            ),
          );
          mainMessageId = textResponse.data.message_id;
        }

        // Gửi từng attachment với ĐÚNG TYPE
        for (let i = 0; i < attachments.length; i++) {
          const payload = {
            recipient: { id: psid },
            message: {
              attachment: {
                type: attachments[i].type, // Dùng đúng type đã xác định khi upload
                payload: {
                  attachment_id: attachments[i].id,
                },
              },
            },
          };

          const response = await firstValueFrom(
            this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
              params,
            }),
          );

          const attachmentMsgId = response.data.message_id;
          attachmentMessageIds.push(attachmentMsgId);

          // Nếu không có text message, dùng message_id của attachment đầu tiên
          if (!mainMessageId && i === 0) {
            mainMessageId = attachmentMsgId;
          }
        }

        if (!mainMessageId) {
          throw new FacebookMessageSendFailedException(
            "Không nhận được message_id từ Facebook",
            psid,
          );
        }

        // Return cả mainMessageId và attachmentMessageIds để lấy attachments
        return {
          message_id: mainMessageId,
          attachment_message_ids: attachmentMessageIds
        };
      } catch (error) {
        this.logger.error(`Failed to send message to ${psid}`, error.stack);
        throwFacebookException(error, "Không thể gửi tin nhắn");
      }
    } else {
      // Gửi text message thông thường
      if (!message) {
        throw new ValidationException(
          "Phải có message hoặc attachments để gửi",
        );
      }

      const payload = {
        recipient: { id: psid },
        message: { text: message },
      };

      try {
        const response = await firstValueFrom(
          this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
            params,
          }),
        );

        return response.data;
      } catch (error) {
        throwFacebookException(error, "Không thể gửi tin nhắn");
      }
    }
  }

  /**
   * Chuẩn hóa attachments từ Facebook API format → Internal format
   * Facebook trả về attachments với structure khác nhau tùy loại:
   * - Image: image_data
   * - Video: video_data  
   * - File/Audio: file_url
   * - Template: generic_template, button_template, etc
   * → Chuẩn hóa về 1 format thống nhất
   */
  normalizeFacebookAttachments(
    raw: any,
  ): { data: NormalizedAttachment[] } | undefined {
    if (!raw) return undefined;

    if (!Array.isArray(raw.data)) {
      return { data: [] };
    }

    const normalized = raw.data.map((att: any): NormalizedAttachment => {
      const id = att.id;
      const size = att.size ?? null;
      const mimeType = att.mime_type ?? null;
      const name = att.name ?? null;

      // 📋 Template: có generic_template hoặc các loại template khác
      if (att.generic_template) {
        return {
          id,
          type: "template",
          size: null,
          url: null,
          mimeType: null,
          name: "Generic Template",
          templateData: {
            type: "generic",
            ...att.generic_template,
          },
        };
      }

      // 📋 Button template
      if (att.button_template) {
        return {
          id,
          type: "template",
          size: null,
          url: null,
          mimeType: null,
          name: "Button Template",
          templateData: {
            type: "button",
            ...att.button_template,
          },
        };
      }

      // 🖼 Image: có image_data
      if (att.image_data) {
        return {
          id,
          type: "image",
          size,
          url: att.image_data.url || null,
          previewUrl: att.image_data.preview_url || null,
          mimeType,
          name,
        };
      }

      // 🎥 Video: có video_data
      if (att.video_data) {
        return {
          id,
          type: "video",
          size,
          url: att.video_data.url || null,
          previewUrl: att.video_data.preview_url || null,
          mimeType,
          name,
        };
      }

      // 📄 File / 🎧 Audio: có file_url
      if (att.file_url) {
        const isAudio = mimeType?.startsWith("audio/");
        return {
          id,
          type: isAudio ? "audio" : "file",
          size,
          url: att.file_url,
          mimeType,
          name,
        };
      }

      // Fallback: không có data cụ thể
      return {
        id,
        type: "file",
        size,
        url: null,
        mimeType,
        name,
      };
    });

    return { data: normalized };
  }

}

