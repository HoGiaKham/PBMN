import { HttpService } from "@nestjs/axios";
import { Inject, Injectable, Logger } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import FormData from "form-data";
import { Client } from "minio";
import { firstValueFrom } from "rxjs";
import {
  FacebookAttachmentUploadFailedException,
  FacebookMessageSendFailedException,
  ResourceNotFoundException,
  throwFacebookException,
  ValidationException,
} from "src/common/exceptions";
import { buildCacheKey } from "src/common/helper/build-cache-key.helper";
import {
  normalizeFacebookAttachments,
  normalizeStickerAttachment,
} from "src/common/helper/extract-message-webhook.helper";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ConversationEntity } from "src/domains/conversation/entities/conversation.entity";
import { UploadFile } from "src/domains/upload/entities/upload-file.entity";
import { User } from "src/domains/users/entities/user.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { AttachmentType } from "src/shared/enums/attachment.enums";
import { MessageType } from "src/shared/enums/message.enums";
import { FACEBOOK_ATTACHMENTS_QUERY } from "src/shared/value-objects/cache.constants";
import {
  FACEBOOK_DEFAULT_LIMIT,
  FACEBOOK_GRAPH_API_URL,
  FACEBOOK_MESSAGE_ATTACHMENTS_ENDPOINT,
  FACEBOOK_MESSAGE_FIELDS,
  FACEBOOK_MESSAGES_ENDPOINT,
  FACEBOOK_SEND_MESSAGE_ENDPOINT
} from "src/shared/value-objects/facebook.constants";
import { Repository } from "typeorm";
import {
  AttachmentInfo,
  SendFacebookMessageDto,
} from "./dto/send-facebook-message.dto";
import { SendReceiptTemplateDto } from "./dto/send-receipt-template.dto";
import { MessageEntity } from "./entities/message.entity";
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

    @InjectRepository(MessageEntity)
    private readonly messageRepo: Repository<MessageEntity>,

    @InjectRepository(ConversationEntity)
    private readonly conversationRepo: Repository<ConversationEntity>,

    @InjectRepository(UploadFile)
    private readonly uploadFileRepo: Repository<UploadFile>,

    private readonly cacheService: CacheService,

    @Inject("MINIO_CLIENT")
    private readonly minioClient: Client,
  ) { }

  /**
   * Lấy danh sách tin nhắn theo conversation ID với pagination
   * Sắp xếp theo thời gian gửi (mới nhất → cũ nhất) để load messages gần đây trước
   * Sử dụng cursor-based pagination (sentAt) để tránh duplicate khi có tin nhắn mới
   *
   * @param conversationId - ID của conversation
   * @param limit - Số lượng messages tối đa (mặc định 50)
   * @param cursor - sentAt timestamp để bắt đầu load (exclusive) - messages cũ hơn cursor này
   * @returns Array messages và hasMore flag
   */
  async getMessagesByConversationPaginated(
    conversationId: number,
    limit: number = 50,
    cursor?: Date,
  ): Promise<{ messages: MessageEntity[]; hasMore: boolean }> {
    const qb = this.messageRepo
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select(["message", "user.id", "user.username", "user.fullName"])
      .where("message.conversationId = :conversationId", { conversationId });

    // Nếu có cursor, chỉ lấy messages cũ hơn cursor (sentAt < cursor)
    if (cursor) {
      qb.andWhere("message.sentAt < :cursor", { cursor });
    }

    // Lấy thêm 1 record để check hasMore
    // Sort theo sentAt - thời gian thực tế của tin nhắn
    const messages = await qb
      .orderBy("message.sentAt", "DESC") // Mới nhất → cũ nhất
      .limit(limit + 1)
      .getMany();

    const hasMore = messages.length > limit;

    // Nếu có nhiều hơn limit, bỏ record cuối
    if (hasMore) {
      messages.pop();
    }

    // Đảo ngược array để trả về theo thứ tự cũ → mới (cho UI hiển thị đúng)
    return {
      messages: messages.reverse(),
      hasMore,
    };
  }

  /**
   * Lấy danh sách tin nhắn theo conversation ID (legacy - không phân trang)
   * Sắp xếp theo thời gian gửi (cũ → mới)
   * @deprecated Sử dụng getMessagesByConversationPaginated thay thế
   */
  async getMessagesByConversation(conversationId: number) {
    return this.messageRepo
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select(["message", "user.id", "user.username", "user.fullName"])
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
   * - Nếu messageId đã tồn tại VÀ là template (RECEIPT, GENERIC, BUTTON, MEDIA) → SKIP update (bảo vệ template data)
   * - Nếu messageId đã tồn tại VÀ là MESSAGE thường → update data
   * - Nếu messageId chưa tồn tại → insert mới
   *
   * ⚠️ Template messages không được update để tránh mất data từ internal
   *
   * @param data - Thông tin message cần lưu
   * @returns Message entity đã lưu
   */
  async createMessage(data: Partial<MessageEntity>) {
    // ⚠️ PROTECTION: Kiểm tra xem message đã tồn tại với template type chưa
    // Nếu đã tồn tại và là template (RECEIPT, GENERIC, BUTTON, MEDIA), thì BỎ QUA update
    // Lý do: Template messages được tạo từ internal, không nên bị overwrite bởi webhook/sync
    const existingMessage = await this.messageRepo
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select(["message", "user.id", "user.username", "user.fullName"])
      .where("message.messageId = :messageId", { messageId: data.messageId })
      .getOne();

    // Nếu message đã tồn tại và là template type, return luôn không update
    if (
      existingMessage &&
      existingMessage.messageType !== MessageType.MESSAGE
    ) {
      return existingMessage;
    }

    // MySQL: INSERT ... ON DUPLICATE KEY UPDATE
    // Atomic operation - 1 query duy nhất, fastest, no race condition
    // Trade-off: Cần update query khi entity thay đổi
    const query = `
      INSERT INTO message (
        messageId, conversationId, channelId, senderPsid, senderName,
        message, attachments, templates, sentAt, direction, fromInternal, internalUserId, messageType, createdAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
      ON DUPLICATE KEY UPDATE
        message = VALUES(message),
        attachments = VALUES(attachments),
        templates = VALUES(templates),
        sentAt = VALUES(sentAt),
        direction = VALUES(direction),
        senderPsid = VALUES(senderPsid),
        senderName = VALUES(senderName),
        messageType = VALUES(messageType)
    `;

    const params = [
      data.messageId,
      data.conversationId,
      data.channelId,
      data.senderPsid,
      data.senderName || null,
      data.message || null,
      data.attachments ? JSON.stringify(data.attachments) : null,
      data.templates ? JSON.stringify(data.templates) : null,
      data.sentAt,
      data.direction,
      data.fromInternal || false,
      data.internalUserId || null,
      data.messageType || MessageType.MESSAGE,
    ];

    await this.messageRepo.query(query, params);

    // Lấy lại message đã lưu để return
    return this.messageRepo
      .createQueryBuilder("message")
      .leftJoinAndSelect("message.internalUser", "user")
      .select(["message", "user.id", "user.username", "user.fullName"])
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
   * Update delivery status cho các messages
   * Set isSent = true cho các messages có messageId trong danh sách mids
   *
   * @param mids - Danh sách message IDs (mids) từ delivery webhook
   * @returns Số lượng messages đã được update
   */
  async updateDelivery(mids: string[]): Promise<number> {
    if (mids.length === 0) {
      return 0;
    }

    // Update isSent = true cho tất cả messages có messageId trong danh sách mids
    const result = await this.messageRepo
      .createQueryBuilder()
      .update(MessageEntity)
      .set({ isSent: true })
      .where("messageId IN (:...mids)", { mids })
      .execute();

    return result.affected || 0;
  }

  /**
   * Tìm các mids chưa hoàn thành (không tồn tại hoặc isSent = false)
   * Sau khi update delivery, select lại các messages theo mids để verify
   *
   * @param mids - Danh sách message IDs (mids) cần kiểm tra
   * @returns Danh sách mids chưa hoàn thành
   */
  async findIncompleteMids(mids: string[]): Promise<string[]> {
    if (mids.length === 0) {
      return [];
    }

    // Select lại tất cả messages có messageId trong danh sách mids
    const messages = await this.messageRepo
      .createQueryBuilder("message")
      .select(["message.messageId", "message.isSent"])
      .where("message.messageId IN (:...mids)", { mids })
      .getMany();

    // Tạo Set các messageId đã có và isSent = true
    const completedMessageIds = new Set(
      messages.filter((msg) => msg.isSent).map((msg) => msg.messageId),
    );

    // Tìm các mids không có trong DB hoặc có nhưng isSent = false
    const incompleteMids = mids.filter((mid) => !completedMessageIds.has(mid));

    return incompleteMids;
  }

  /**
   * Lấy thông tin đầy đủ của message từ Facebook API
   * Sử dụng để lấy attachment details sau khi gửi
   */
  async getMessageFromFacebook(messageId: string, accessToken: string) {
    const maxRetries = 10;
    const retryDelay = 3000; // 3 seconds

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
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
          fields:
            "id,from,to,message,created_time,sticker,attachments,thread_id",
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
        if (attempt === maxRetries) {
          throwFacebookException(
            error,
            "Không thể lấy thông tin tin nhắn từ Facebook",
          );
        } else {
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
        }
      }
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
    conversation: ConversationEntity,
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
        throwFacebookException(
          error,
          `Failed to fetch messages page ${fbConversationId}: ${error.message}`,
        );
      }
    }

    // 2. Lưu từng message vào DB (sử dụng upsert để tránh duplicate)
    let synced = 0;
    let lastMessage: any = null;

    for (const msg of messages) {
      try {
        // Xử lý attachments
        let normalizedAttachments =
          normalizeFacebookAttachments(msg.attachments) || undefined;

        // Xử lý sticker
        if (msg.sticker) {
          normalizedAttachments = normalizeStickerAttachment(
            msg.sticker,
            msg.id,
            normalizedAttachments,
          );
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
   * Flow: Upload attachments → Gửi qua Facebook API → Build attachments metadata → Lưu DB → Emit socket
   */
  async handleSendMessage(
    user: User,
    dto: SendFacebookMessageDto,
  ): Promise<HttpResult> {
    try {
      const { id: userId } = user;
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

      // try {
      //   const response = await firstValueFrom(
      //     this.httpService.post(FACEBOOK_PASS_THREAD_CONTROL_ENDPOINT, {
      //       recipient: {
      //         id: psid,
      //       },
      //       // target_thread_id: conversationId,
      //       target_app_id: process.env.FACEBOOK_CLIENT_ID,
      //       metadata: "Human agent taking over",
      //     }, {
      //       params: {
      //         access_token: accessToken,
      //       },
      //     }),
      //   );

      //   console.log(response.data);

      // } catch (error) {
      //   throwFacebookException(error, "Không thể chuyển quyền thread");
      // }

      // 2. Gửi tin nhắn (và attachments) tới Facebook
      // sendToFacebook sẽ trả về attachments metadata với đầy đủ thông tin
      const pageId = channel.providerId; // Facebook Page ID
      const fbResponse = await this.sendToFacebook(
        psid,
        message,
        accessToken,
        pageId,
        attachments,
      );

      const sentAt = new Date();

      // 3. Insert từng message vào database
      // - Nếu có text message → insert 1 message cho text
      // - Mỗi attachment → insert 1 message riêng với attachment metadata của nó
      const insertedMessages: MessageEntity[] = [];

      // Insert text message (nếu có)
      if (message) {
        const textMsg = await this.createMessage({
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
        });
        if (textMsg) {
          insertedMessages.push(textMsg);
        }
      }

      // Insert từng attachment message
      if (fbResponse.attachments && fbResponse.attachments.length > 0) {
        for (const attachmentMetadata of fbResponse.attachments) {
          const attachmentMsg = await this.createMessage({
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

  /**
   * Gửi receipt template tới Facebook
   */
  async handleSendReceiptTemplate(
    user: User,
    dto: SendReceiptTemplateDto,
  ): Promise<HttpResult> {
    try {
      const { id: userId, username } = user;
      const {
        psid,
        conversationId,
        channelId,
        recipient_name,
        order_number,
        currency,
        payment_method,
        summary,
        elements,
        address,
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

      // 2. Tạo receipt template payload từ DTO
      const attachment = {
        type: "template",
        payload: {
          template_type: "receipt",
          recipient_name,
          order_number,
          currency,
          payment_method: payment_method || "COD",
          ...(dto.order_url && { order_url: dto.order_url }),
          ...(dto.timestamp && { timestamp: dto.timestamp }),
          summary: {
            total_cost: summary.total_cost,
            total_tax: summary.total_tax,
            shipping_cost: summary.shipping_cost,
            subtotal: summary.subtotal,
          },
          elements,
          ...(address && { address }),
        },
      };

      const receiptPayload = {
        recipient: { id: psid },
        message: {
          attachment,
        },
      };

      // 3. Gửi receipt template tới Facebook
      const fbResponse = await this.sendReceiptTemplateToFacebook(
        receiptPayload,
        accessToken,
      );

      const sentAt = new Date();

      // 4. Lưu tin nhắn vào database
      const newMsg = await this.createMessage({
        messageId: fbResponse.message_id,
        conversationId,
        channelId,
        senderPsid: psid,
        senderName: username,
        attachments: { data: [attachment] },
        sentAt: sentAt,
        fromInternal: true,
        internalUserId: userId,
        direction: "outbound",
        messageType: MessageType.RECEIPT_TEMPLATE,
      });

      // 5. Cập nhật conversation (snippet, lastMessageAt)
      const conversation = await this.conversationRepo.findOne({
        where: { id: conversationId },
      });

      if (conversation) {
        const snippet = `Bạn đã gửi đơn hàng #${order_number}`;

        conversation.snippet = snippet;
        conversation.lastMessageAt = sentAt;
        conversation.isRead = true;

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
        message: "Gửi receipt template thành công",
        data: { messageId: fbResponse.message_id, attachment },
      };
    } catch (error) {
      // handleFacebookApiError(error);
      return {
        success: false,
        message: error.message || "Không thể gửi receipt template",
        errorCode: error.code || "SEND_RECEIPT_TEMPLATE_FAILED",
        statusCode: error.status || 500,
        details: error.response?.error || undefined,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Gửi receipt template tới Facebook
   */
  private async sendReceiptTemplateToFacebook(
    payload: any,
    accessToken: string,
  ): Promise<{ message_id: string }> {
    const response = await this.httpService.axiosRef.post(
      FACEBOOK_SEND_MESSAGE_ENDPOINT,
      payload,
      {
        params: { access_token: accessToken },
        headers: { "Content-Type": "application/json" },
      },
    );

    if (!response.data.message_id) {
      throw new Error("Facebook không trả về message_id");
    }

    return { message_id: response.data.message_id };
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
   *    - IMAGE: Nếu có attachmentId → dùng payload với attachment_id
   *    - VIDEO/FILE/AUDIO: Check cache trước → nếu không có thì upload lên Facebook → cache lại
   * 3. Return mainMessageId (của text hoặc attachment đầu tiên) + tất cả attachment message IDs
   *
   * @returns { message_id: string, attachment_message_ids?: string[] }
   */
  /**
   * Gửi tin nhắn đến Facebook và trả về metadata đầy đủ cho attachments
   * Mỗi attachment sẽ có message_id (mid) tương ứng với request gửi đến Facebook
   *
   * @returns {
   *   message_id: string - Main message ID (text message hoặc attachment đầu tiên)
   *   attachments?: Array<NormalizedAttachment> - Metadata đầy đủ cho mỗi attachment (mid, attachmentId, name, type, url, mimeType, size, etc.)
   * }
   */
  private async sendToFacebook(
    psid: string,
    message: string | undefined,
    accessToken: string,
    pageId: string,
    attachments?: Array<AttachmentInfo>,
  ): Promise<{
    message_id: string;
    attachments?: NormalizedAttachment[];
  }> {
    const params = { access_token: accessToken };

    // Nếu có attachments, gửi từng attachment riêng lẻ
    if (attachments && attachments.length > 0) {
      try {
        let mainMessageId: string | undefined;
        const attachmentsMetadata: NormalizedAttachment[] = [];

        // Gửi text message trước (nếu có)
        if (message) {
          const textResponse = await firstValueFrom(
            this.httpService.post(
              FACEBOOK_SEND_MESSAGE_ENDPOINT,
              {
                recipient: { id: psid },
                message: { text: message },
                messaging_type: "MESSAGE_TAG",
                tag: "HUMAN_AGENT",
              },
              { params },
            ),
          );
          mainMessageId = textResponse.data.message_id;
        }

        // Gửi từng attachment với ĐÚNG TYPE
        for (let i = 0; i < attachments.length; i++) {
          const attachment = attachments[i];
          let attachmentId: string | undefined = attachment.attachmentId;
          let attachmentMsgId: string | undefined;

          // Chỉ IMAGE mới có attachmentId trong entity upload_files
          // VIDEO/FILE/AUDIO không có attachmentId vì không thể reusable lâu dài
          if (attachment.type === AttachmentType.IMAGE && attachmentId) {
            // IMAGE với attachmentId → dùng payload với attachment_id
            const payload = {
              recipient: { id: psid },
              message: {
                attachment: {
                  type: attachment.type,
                  payload: {
                    attachment_id: attachmentId,
                  },
                },
              },
            };

            const response = await firstValueFrom(
              this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
                params,
              }),
            );

            attachmentMsgId = response.data.message_id;

            // Nếu không có text message, dùng message_id của attachment đầu tiên
            if (!mainMessageId && i === 0) {
              mainMessageId = attachmentMsgId;
            }
          } else {
            // VIDEO/FILE/AUDIO hoặc IMAGE không có attachmentId → upload trong lúc gửi
            attachmentId = await this.getOrUploadAttachment(
              pageId,
              attachment.id,
              attachment.type,
              accessToken,
              attachment.url, // URL từ DTO = relativePath
              attachment.name, // Tên file từ DTO
              attachment.mimeType, // MIME type từ DTO
            );

            if (!attachmentId) {
              throw new FacebookMessageSendFailedException(
                `Không thể upload attachment ${attachment.id} lên Facebook`,
                psid,
              );
            }

            // Gửi với attachment_id vừa upload
            const payload = {
              recipient: { id: psid },
              message: {
                attachment: {
                  type: attachment.type,
                  payload: {
                    attachment_id: attachmentId,
                  },
                },
              },
            };

            const response = await firstValueFrom(
              this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
                params,
              }),
            );

            attachmentMsgId = response.data.message_id;

            // Nếu không có text message, dùng message_id của attachment đầu tiên
            if (!mainMessageId && i === 0) {
              mainMessageId = attachmentMsgId;
            }
          }

          // Lưu metadata cho attachment này với message_id (mid) từ response
          if (attachmentMsgId) {
            // Build URL từ bucket và relativePath nếu có
            let attachmentUrl: string | null = null;
            if (attachment.url) {
              const firstSlashIndex = attachment.url.indexOf("/");
              if (firstSlashIndex > 0) {
                const bucket = attachment.url.substring(0, firstSlashIndex);
                const relativePath = attachment.url.substring(
                  firstSlashIndex + 1,
                );
                attachmentUrl = `${bucket}/${relativePath}`;
              } else {
                attachmentUrl = attachment.url;
              }
            }

            attachmentsMetadata.push({
              id: attachmentMsgId, // Message ID (mid) - ID của message từ Facebook response
              type: attachment.type as NormalizedAttachment["type"],
              size: attachment.size || null,
              url: attachmentUrl,
              mimeType: attachment.mimeType || null,
              name: attachment.name || null,
              attachmentId: attachmentId || null, // Facebook attachment_id
            });
          }
        }

        if (!mainMessageId) {
          throw new FacebookMessageSendFailedException(
            "Không nhận được message_id từ Facebook",
            psid,
          );
        }

        // Return message_id và attachments metadata với đầy đủ mid và attachmentId
        return {
          message_id: mainMessageId,
          attachments:
            attachmentsMetadata.length > 0 ? attachmentsMetadata : undefined,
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
        messaging_type: "MESSAGE_TAG",
        tag: "HUMAN_AGENT",
      };

      try {
        const response = await firstValueFrom(
          this.httpService.post(FACEBOOK_SEND_MESSAGE_ENDPOINT, payload, {
            params,
          }),
        );

        return {
          message_id: response.data.message_id,
        };
      } catch (error) {
        throwFacebookException(error, "Không thể gửi tin nhắn");
      }
    }
  }

  /**
   * Lấy attachmentId từ cache hoặc upload lên Facebook nếu chưa có
   * Cache key được tạo bằng buildCacheKey với pageId và relativePath
   * TTL: 1 giờ (3600 giây)
   *
   * Cache dựa trên pageId + relativePath vì cùng 1 file (cùng đường dẫn) với cùng pageId
   * sẽ là cùng 1 file, không cần upload lại nhiều lần.
   *
   * @param pageId - Facebook Page ID
   * @param uploadFileId - ID của upload file trong DB (để lấy metadata)
   * @param attachmentType - Loại attachment (video/file/audio)
   * @param accessToken - Page Access Token
   * @returns Facebook attachment_id
   */
  private async getOrUploadAttachment(
    pageId: string,
    uploadFileId: number,
    attachmentType: AttachmentType,
    accessToken: string,
    url?: string, // URL từ DTO = relativePath
    name?: string, // Tên file từ DTO
    mimeType?: string, // MIME type từ DTO
  ): Promise<string> {
    let relativePath: string;
    let bucket: string;
    let originalName: string;
    let fileMimeType: string;

    if (url) {
      // Dùng url từ DTO (url đã bao gồm bucket/relativePath)
      // Parse bucket từ đầu url (format: "bucket/relativePath")
      const firstSlashIndex = url.indexOf("/");

      if (firstSlashIndex > 0) {
        // URL có format "bucket/relativePath"
        bucket = url.substring(0, firstSlashIndex);
        relativePath = url.substring(firstSlashIndex + 1);
      } else {
        // URL không có bucket prefix, dùng mặc định
        bucket = "facebook-attachments";
        relativePath = url;
      }

      // Dùng metadata từ DTO nếu có, nếu không thì query DB
      originalName = name || `file_${uploadFileId}`;
      fileMimeType = mimeType || "application/octet-stream";

      // Nếu thiếu metadata, vẫn cần query DB để lấy
      if (!name || !mimeType) {
        const uploadFile = await this.uploadFileRepo.findOne({
          where: { id: uploadFileId },
          select: ["originalName", "mimeType", "bucket"],
        });

        if (uploadFile) {
          originalName = name || uploadFile.originalName;
          fileMimeType = mimeType || uploadFile.mimeType;
        }
      }
    } else {
      // Fallback: query DB nếu không có url
      const uploadFile = await this.uploadFileRepo.findOne({
        where: { id: uploadFileId },
      });

      if (!uploadFile) {
        throw new ResourceNotFoundException("UploadFile", uploadFileId);
      }

      relativePath = uploadFile.relativePath;
      bucket = uploadFile.bucket;
      originalName = uploadFile.originalName;
      fileMimeType = uploadFile.mimeType;
    }

    // 2. Tạo cache key dựa trên pageId và relativePath (buildCacheKey sẽ tự động hash)
    const cacheKey = buildCacheKey(FACEBOOK_ATTACHMENTS_QUERY, {
      pageId,
      relativePath,
    });

    // 3. Check cache trước
    const cachedAttachmentId = await this.cacheService.get<string>(cacheKey);

    if (cachedAttachmentId) {
      this.logger.log(
        `Using cached attachment_id for page ${pageId}, file ${relativePath}: ${cachedAttachmentId}`,
      );
      return cachedAttachmentId;
    }

    // 4. Lấy file buffer từ MinIO
    const fileBuffer = await this.getFileBufferFromMinIO(bucket, relativePath);

    // 5. Upload lên Facebook Message Attachments API
    const attachmentId = await this.uploadAttachmentToFacebook(
      pageId,
      fileBuffer,
      originalName,
      fileMimeType,
      attachmentType,
      accessToken,
    );

    // 6. Cache attachmentId với TTL 1 giờ (3600 giây)
    await this.cacheService.set(cacheKey, attachmentId, {
      ttlSeconds: 3600, // 1 hour
      tags: [`${FACEBOOK_ATTACHMENTS_QUERY}:${pageId}`], // Tag để có thể xóa cache theo page nếu cần
    });

    this.logger.log(
      `Uploaded and cached attachment for page ${pageId}, file ${relativePath} → attachment_id: ${attachmentId}`,
    );

    return attachmentId;
  }

  /**
   * Lấy file buffer từ MinIO
   *
   * @param bucket - MinIO bucket name
   * @param relativePath - File path trong MinIO
   * @returns File buffer
   */
  private async getFileBufferFromMinIO(
    bucket: string,
    relativePath: string,
  ): Promise<Buffer> {
    try {
      const stream = await this.minioClient.getObject(bucket, relativePath);

      // Convert stream to buffer
      const chunks: Buffer[] = [];
      for await (const chunk of stream) {
        chunks.push(chunk);
      }

      return Buffer.concat(chunks);
    } catch (error) {
      this.logger.error(
        `Failed to get file from MinIO: ${bucket}/${relativePath}`,
        error.stack,
      );
      throw new ResourceNotFoundException(
        `File not found in MinIO: ${relativePath}`,
      );
    }
  }

  /**
   * Upload attachment lên Facebook Message Attachments API
   *
   * @param pageId - Facebook Page ID
   * @param fileBuffer - File buffer để upload
   * @param filename - Tên file gốc
   * @param mimeType - MIME type của file
   * @param attachmentType - Loại attachment (video/file/audio)
   * @param accessToken - Page Access Token
   * @returns Facebook attachment_id
   */
  private async uploadAttachmentToFacebook(
    pageId: string,
    fileBuffer: Buffer,
    filename: string,
    mimeType: string,
    attachmentType: AttachmentType,
    accessToken: string,
  ): Promise<string> {
    try {
      const form = new FormData();
      form.append(
        "message",
        JSON.stringify({
          attachment: {
            type: attachmentType,
            payload: {
              is_reusable: true, // Video/file/audio không thể reusable lâu dài
            },
          },
        }),
      );
      form.append("filedata", fileBuffer, {
        filename,
        contentType: mimeType,
      });

      const response = await firstValueFrom(
        this.httpService.post(
          FACEBOOK_MESSAGE_ATTACHMENTS_ENDPOINT(pageId),
          form,
          {
            params: { access_token: accessToken },
            headers: form.getHeaders(),
          },
        ),
      );

      const attachmentId = response.data.attachment_id;

      if (!attachmentId) {
        throw new FacebookAttachmentUploadFailedException(
          "Facebook không trả về attachment_id",
          filename,
        );
      }

      return attachmentId;
    } catch (error) {
      this.logger.error(
        `Failed to upload attachment to Facebook: ${filename}`,
        error.stack,
      );

      const fbError = error?.response?.data?.error;
      throw new FacebookAttachmentUploadFailedException(
        fbError?.message || error.message || "Unknown error",
        filename,
        fbError,
      );
    }
  }

  /**
   * Format dữ liệu message cho database:
   * 1. Lấy thông tin chi tiết message từ Facebook API
   * 2. Trích xuất sender name từ Facebook message
   * 3. Normalize attachments (hình ảnh, file, etc.)
   * 4. Xử lý sticker riêng biệt
   * 5. Trả về senderName và normalizedAttachments
   */
  async formatMessageForDatabase(payload: {
    mid: string,
    psid: string,
    direction: "inbound" | "outbound",
    accessToken: string,
    referral?: any,
  }): Promise<{
    conversationId?: string;
    senderName?: string;
    conversationName?: string;
    normalizedAttachments?: any;
  }> {
    const { mid, psid, direction, accessToken } = payload;
    try {
      // Lấy thông tin chi tiết message từ Facebook API bằng message ID
      const fbMessage = await this.getMessageFromFacebook(mid, accessToken);

      let normalizedAttachments: any = undefined;
      // Trích xuất sender name từ Facebook message data
      const senderName = fbMessage.from?.name || undefined;
      const conversationName =
        direction === "inbound"
          ? senderName
          : fbMessage.to?.data?.find((item: any) => item.id === psid)?.name ||
          undefined;

      // Normalize attachments (hình ảnh, file, video, etc.) từ Facebook format sang format chuẩn
      if (fbMessage.attachments) {
        normalizedAttachments = normalizeFacebookAttachments(
          fbMessage.attachments,
        );
      }

      // Xử lý sticker riêng biệt vì sticker có cấu trúc khác với attachments thông thường
      if (fbMessage.sticker) {
        normalizedAttachments = normalizeStickerAttachment(
          fbMessage.sticker,
          fbMessage.id,
          normalizedAttachments,
        );
      }

      return {
        senderName,
        conversationName,
        normalizedAttachments,
        conversationId: fbMessage?.thread_id,
      };
    } catch (error) {
      // Nếu không lấy được thông tin từ Facebook API, log lỗi và throw error để execute bắt lại
      this.logger.error(
        `Failed to fetch message from Facebook: mid=${mid}, psid=${psid}, direction=${direction}`,
        error,
      );
      // Throw error để execute bắt lại và xử lý lỗi
      throw new Error(
        `Failed to format message for database: ${error.message || "Unknown error"} (mid=${mid}, psid=${psid})`,
      );
    }
  }
}
