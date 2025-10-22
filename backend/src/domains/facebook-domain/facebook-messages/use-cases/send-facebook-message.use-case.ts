import { Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import FormData from "form-data";
import {
  FacebookAttachmentUploadFailedException,
  FacebookMessageSendFailedException,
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
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_SEND_MESSAGE_ENDPOINT,
} from "src/shared/value-objects/facebook.constants";
import { HttpService } from "@nestjs/axios";
import { FacebookConversationEntity } from "../../facebook-conversations/entities/facebook-conversation.entity";
import { FacebookMessageEntity } from "../entities/facebook-message.entity";
import { NormalizedAttachment } from "../types/normalized-attachment.type";
import { SendFacebookMessageDto } from "../dto/send-facebook-message.dto";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

/**
 * Use case for sending Facebook messages
 * Handles the complete flow of sending messages with attachments
 */
@Injectable()
export class SendFacebookMessageUseCase {
  private readonly logger = new Logger(SendFacebookMessageUseCase.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly channelsService: ChannelsService,
    private readonly notificationGateway: NotificationGateway,
    @InjectRepository(FacebookMessageEntity)
    private readonly messageRepo: Repository<FacebookMessageEntity>,
    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
  ) {}

  /**
   * Execute the send message use case
   */
  async execute(
    user: User,
    dto: SendFacebookMessageDto,
    createMessageFn: (data: Partial<FacebookMessageEntity>) => Promise<FacebookMessageEntity | null>,
  ): Promise<HttpResult> {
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
      const newMsg = await createMessageFn({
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

      if (!newMsg) {
        throw new Error('Failed to create message');
      }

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
   * Lấy thông tin đầy đủ của message từ Facebook API
   * Sử dụng để lấy attachment details sau khi gửi
   */
  private async getMessageFromFacebook(messageId: string, accessToken: string) {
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
   * Chuẩn hóa attachments từ Facebook API format → Internal format
   * Facebook trả về attachments với structure khác nhau tùy loại:
   * - Image: image_data
   * - Video: video_data  
   * - File/Audio: file_url
   * - Template: generic_template, button_template, etc
   * → Chuẩn hóa về 1 format thống nhất
   */
  private normalizeFacebookAttachments(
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
