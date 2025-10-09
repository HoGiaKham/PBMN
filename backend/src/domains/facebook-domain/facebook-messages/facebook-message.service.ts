import { HttpService } from "@nestjs/axios";
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { firstValueFrom } from "rxjs";
import FormData from "form-data";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { User } from "src/domains/users/entities/user.entity";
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
import { SendFacebookMessageDto } from "./dto/send-facebook-message.dto";
import { FacebookMessageEntity } from "./entities/facebook-message.entity";
import { NormalizedAttachment } from "./types/normalized-attachment.type";
import { handleFacebookApiError } from "src/common/helper/handle-facebook-api-error";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";

@Injectable()
export class FacebookMessageService {
  constructor(
    private readonly httpService: HttpService,

    private readonly channelsService: ChannelsService,

    private readonly notificationGateway: NotificationGateway,

    @InjectRepository(FacebookMessageEntity)
    private readonly messageRepo: Repository<FacebookMessageEntity>,

    @InjectRepository(FacebookConversationEntity)
    private readonly conversationRepo: Repository<FacebookConversationEntity>,
  ) {}

  async getMessagesByConversation(conversationId: number) {
    return this.messageRepo.find({
      where: { conversationId },
      order: { sentAt: "ASC" },
      relations: ["internalUser"],
    });
  }

  async getByMessageId(messageId: string) {
    return this.messageRepo.findOne({ where: { messageId } });
  }

  async createMessage(data: Partial<FacebookMessageEntity>) {
    const msg = this.messageRepo.create(data);
    return this.messageRepo.save(msg);
  }

  async deleteMessage(id: number) {
    return this.messageRepo.delete(id);
  }

  async getMessageFromFacebook(messageId: string, accessToken: string) {
    try {
      const params: Record<string, string | number | string[] | undefined> = {
        access_token: accessToken,
        fields: "sticker,attachments",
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
      console.log("lỗi");
      handleFacebookApiError(error);
    }
  }

  /**
   * Sync messages từ Facebook cho một conversation
   * Method này có thể tái sử dụng ở nhiều nơi
   */
  async syncConversationMessagesInternal(
    conversation: FacebookConversationEntity,
    fbConversationId: string,
    accessToken: string,
  ): Promise<{ synced: number; lastMessage: any }> {
    const messages: any[] = [];
    let beforeCursor: string | undefined = undefined;
    let hasNext = true;

    // 1. Lấy toàn bộ messages từ Facebook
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
        console.error(
          "Lỗi khi gọi Facebook API:",
          error?.response?.data || error.message,
        );
        hasNext = false;
      }
    }

    // 2. Lưu từng message vào DB
    let synced = 0;
    let lastMessage: any = null;

    for (const msg of messages) {
      try {
        // Kiểm tra message đã tồn tại chưa
        const exists = await this.messageRepo.findOne({
          where: { messageId: msg.id },
        });

        if (exists) {
          continue; // Skip nếu đã có
        }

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

        // Lưu message
        const newMsg = this.messageRepo.create({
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

        await this.messageRepo.save(newMsg);

        // Lưu message cuối cùng để return
        lastMessage = {
          ...msg,
          normalizedAttachments,
          direction,
        };

        synced++;
      } catch (error) {
        console.error(`Failed to sync message ${msg.id}:`, error.message);
      }
    }

    return { synced, lastMessage };
  }

  /**
   * Sync messages từ Facebook (API endpoint cho user)
   */
  async syncMessagesFromFacebook(
    userId: number,
    conversationId: number,
  ): Promise<HttpResult> {
    const conv = await this.conversationRepo.findOne({
      where: { id: conversationId },
      relations: ["channel"],
    });

    if (!conv) throw new NotFoundException("Conversation không tồn tại");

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

  async handleSendMessage(user: User, dto: SendFacebookMessageDto) {
    const { id: userId, username } = user;
    const { psid, message, conversationId, channelId, attachmentIds } = dto;

    // Lấy channel + accessToken xác thực user có quyền
    const channel: Channel = await this.channelsService.getById(
      userId,
      channelId,
    );
    const accessToken = channel.accountChannels?.find(
      (ac) => ac.userId === userId,
    )?.accessToken;

    if (!accessToken) {
      throw new NotFoundException(
        "Không tìm thấy pageAccessToken cho user/channel",
      );
    }

    // Gửi message tới Facebook
    const fbResponse = await this.sendToFacebook(
      psid,
      message,
      accessToken,
      attachmentIds,
    );

    const sentAt = new Date();

    // Chuẩn bị attachments để lưu vào DB (nếu có)
    const normalizedAttachments = attachmentIds
      ? {
          data: attachmentIds.map((id) => ({
            id,
            type: "attachment", // Facebook attachment ID, type không rõ tại đây
            url: null,
            size: null,
            mimeType: null,
            name: null,
          })),
        }
      : null;

    // Lưu vào DB nếu gửi thành công
    const newMsg = this.messageRepo.create({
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

    await this.messageRepo.save(newMsg);

    // 🔄 Cập nhật snippet của conversation sau khi gửi tin
    const conversation = await this.conversationRepo.findOne({
      where: { id: conversationId },
    });

    if (conversation) {
      // Tạo snippet với prefix "Bạn: " cho outbound message
      const snippet = generateConversationSnippet(
        message || null,
        normalizedAttachments,
        "outbound",
        conversation.userName,
      );

      // Cập nhật conversation
      conversation.snippet = snippet;
      conversation.lastMessageAt = sentAt;
      conversation.isRead = true; // Đánh dấu đã đọc khi gửi tin đi

      const updatedConversation =
        await this.conversationRepo.save(conversation);

      // 📡 Phát socket ra group (giống như webhook handlers)
      const roomId = `channel:${channelId}`;
      this.notificationGateway.sendToGroup(
        roomId,
        newMsg as any,
        `channel:${channelId}:new_message`,
      );
      this.notificationGateway.sendToGroup(
        roomId,
        updatedConversation as any,
        `channel:${channelId}:conversation_update`,
      );
    }

    return { success: true, messageId: fbResponse.message_id };
  }

  /**
   * Upload attachment trực tiếp lên Facebook, nhận attachment_id
   * Sử dụng Attachment Upload API
   */
  async uploadAttachmentToFacebook(
    file: Express.Multer.File,
    pageId: string,
    accessToken: string,
  ): Promise<string> {
    const form = new FormData();

    // Xác định type dựa vào mime type
    let attachmentType = "file";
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

      return response.data.attachment_id;
    } catch (error) {
      console.error(
        "Upload attachment lên Facebook thất bại:",
        error?.response?.data || error.message,
      );
      throw new BadRequestException("Không thể upload attachment lên Facebook");
    }
  }

  /**
   * Gửi tin nhắn với attachment IDs (đã upload trước)
   */
  private async sendToFacebook(
    psid: string,
    message: string | undefined,
    accessToken: string,
    attachmentIds?: string[],
  ) {
    const params = { access_token: accessToken };

    // Nếu có attachments, gửi với attachment IDs
    if (attachmentIds && attachmentIds.length > 0) {
      // Nếu có nhiều attachments, dùng Generic Template
      if (attachmentIds.length > 1) {
        const payload = {
          recipient: { id: psid },
          message: {
            attachment: {
              type: "template",
              payload: {
                template_type: "generic",
                elements: attachmentIds.map((id) => ({
                  attachment_id: id,
                })),
              },
            },
          },
        };

        try {
          const response = await firstValueFrom(
            this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
              params,
            }),
          );

          // Gửi text message riêng nếu có
          if (message) {
            await firstValueFrom(
              this.httpService.post(
                FACEBOOK_SEND_MESSAGE_ENDPOINT,
                {
                  recipient: { id: psid },
                  message: { text: message },
                },
                { params },
              ),
            );
          }

          return response.data;
        } catch (error) {
          console.error(
            "Gửi Facebook thất bại:",
            error?.response?.data || error.message,
          );
          throw new BadRequestException("Không thể gửi tin nhắn Facebook");
        }
      } else {
        // 1 attachment - gửi thông thường
        const payload: any = {
          recipient: { id: psid },
          message: {
            attachment: {
              type: "image", // Facebook sẽ tự detect type từ attachment_id
              payload: {
                attachment_id: attachmentIds[0],
              },
            },
          },
        };

        // Thêm text nếu có
        if (message) {
          payload.message.text = message;
        }

        try {
          const response = await firstValueFrom(
            this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
              params,
            }),
          );

          return response.data;
        } catch (error) {
          console.error(
            "Gửi Facebook thất bại:",
            error?.response?.data || error.message,
          );
          throw new BadRequestException("Không thể gửi tin nhắn Facebook");
        }
      }
    } else {
      // Gửi text message thông thường
      if (!message) {
        throw new BadRequestException(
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
        console.error(
          "Gửi Facebook thất bại:",
          error?.response?.data || error.message,
        );
        throw new BadRequestException("Không thể gửi tin nhắn Facebook");
      }
    }
  }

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

      // 🖼 Image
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

      // 🎥 Video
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

      // 📄 File / 🎧 Audio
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

      // fallback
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
