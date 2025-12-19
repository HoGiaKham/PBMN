import { Injectable, Logger } from "@nestjs/common";
import {
  extractMessageData,
  extractUserNameFromFacebookConversation,
} from "src/common/helper/extract-message-webhook.helper";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";
import { extractPhoneNumbersWithVariants } from "src/common/helper/handle-phone-number.helper";
import { GetChannelByProviderIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-provider-id.usecase";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { FacebookMessageService } from "src/domains/facebook-domain/facebook-messages/facebook-message.service";
import { FormatMessageForDatabaseUseCase } from "src/domains/facebook-domain/facebook-messages/application/use-cases/format-message-for-database.usecase";
import { SyncConversationMessagesUseCase } from "src/domains/facebook-domain/facebook-messages/application/use-cases/sync-conversation-messages.usecase";
import { GetConversationByPsidUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/get-conversation-by-psid.usecase";
import { GetConversationsFromFacebookByPageIdUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/get-conversations-from-facebook-by-page-id.usecase";
import { CreateOrUpdateConversationUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/create-or-update-conversation.usecase";
import { UpsertConversationUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/upsert-conversation.usecase";
import { UpdateConversationBatchUseCase } from "src/domains/facebook-domain/facebook-conversations/application/use-cases/update-conversation-batch.usecase";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { WebhookActionResult } from "src/interfaces/queue-webhook/interfaces/webhook-action-result.type";
import { TelesaleProducer } from "src/interfaces/queue/producers/telesale.producer";
import {
  ensurePhoneNumberVariants,
  mergePhoneNumberVariants,
  PhoneNumberVariants,
} from "src/common/helper/handle-phone-number.helper";
import { TelesalesTaskSourceType } from "src/shared/enums/telesales.enums";

@Injectable()
export class FacebookMessageExecutor implements IFacebookActionExecutor {
  private readonly logger = new Logger(FacebookMessageExecutor.name);
  readonly type = FACEBOOK_ACTIONS.FACEBOOK_MESSAGE;

  constructor(
    private readonly notificationGateway: NotificationGateway,
    private readonly getChannelByProviderIdUseCase: GetChannelByProviderIdUseCase,
    private readonly facebookMessageService: FacebookMessageService,
    private readonly telesaleProducer: TelesaleProducer,
    private readonly formatMessageForDatabaseUseCase: FormatMessageForDatabaseUseCase,
    private readonly syncConversationMessagesUseCase: SyncConversationMessagesUseCase,
    private readonly getConversationByPsidUseCase: GetConversationByPsidUseCase,
    private readonly getConversationsFromFacebookByPageIdUseCase: GetConversationsFromFacebookByPageIdUseCase,
    private readonly createOrUpdateConversationUseCase: CreateOrUpdateConversationUseCase,
    private readonly upsertConversationUseCase: UpsertConversationUseCase,
    private readonly updateConversationBatchUseCase: UpdateConversationBatchUseCase,
  ) {}

  /**
   * Luồng xử lý chính cho Facebook Message Webhook:
   * 1. Validate payload object type (phải là "page")
   * 2. Duyệt qua tất cả entry và messaging events từ webhook
   * 3. Xử lý từng message: tìm channel, tạo/cập nhật conversation, lưu message
   * 4. Gửi thông báo real-time qua websocket
   * 5. Trả về kết quả tổng hợp số lượng xử lý thành công/thất bại
   *
   * LUỒNG FUNCTION CALLS:
   * execute()
   *   └── processMessage() (cho mỗi message)
   *       ├── determineDirectionAndChannel(): Xác định direction của tin nhắn
   *       ├── getValidAccessToken(): Lấy access token hợp lệ từ channel
   *       ├── extractMessageData(): Trích xuất dữ liệu message từ webhook
   *       ├── getOrCreateConversation()
   *       │   └── createNewConversationWithSync()
   *       │       ├── extractUserNameFromFacebookConversation()
   *       │       ├── updateConversationAfterSync()
   *       │       └── sendConversationSyncedNotification()
   *       ├── formatMessageForDatabase()
   *       │   └── normalizeStickerAttachment()
   *       ├── facebookMessageService.createMessage()
   *       ├── prepareConversationUpdateData()
   *       ├── facebookConversationService.updateConversationBatch()
   *       └── sendSocketNotifications()
   */
  async execute(payload: any): Promise<WebhookActionResult> {
    try {
      // Executor nhận trực tiếp 1 messaging item từ handler
      const messaging = payload?.messaging;
      const entryId = payload?.entryId;
      const webhookLogId = payload?.webhookLogId;

      if (!messaging) {
        return {
          success: false,
          isError: true,
          errors: [
            {
              type: "message",
              message: "Invalid payload: missing messaging",
            },
          ],
        };
      }

      // Khởi tạo metadata object để track các thông tin qua các hàm con
      const metadata: Record<string, any> = {};

      // Xử lý một message đơn lẻ
      // Metadata được set trực tiếp vào object được truyền vào
      const result = await this.processMessage(
        messaging,
        entryId,
        metadata,
        webhookLogId,
      );

      if (result.success) {
        return {
          success: true,
          description: result.message || "Message processed successfully",
          metadata,
        };
      } else {
        return {
          success: false,
          isError: true,
          errors: [
            {
              type: "message",
              message: "Message processing skipped",
            },
          ],
          metadata,
        };
      }
    } catch (error) {
      this.logger.error(`Failed to process message: ${error.message}`);
      // Kiểm tra xem error có metadata không (từ getConversationsFromFacebookByPageId)
      // Nếu có thì sử dụng, nếu không thì tạo mới
      const errorWithMetadata = error as { metadata?: Record<string, any> };
      const errorMetadata: Record<string, any> = errorWithMetadata.metadata || {
        error: true,
        errorMessage: error.message || "Unknown error",
        errorStack: error.stack,
        timestamp: Date.now(),
      };

      // Đảm bảo có các field cơ bản
      if (!errorMetadata.error) {
        errorMetadata.error = true;
      }
      if (!errorMetadata.errorMessage) {
        errorMetadata.errorMessage = error.message || "Unknown error";
      }
      if (!errorMetadata.errorStack) {
        errorMetadata.errorStack = error.stack;
      }
      if (!errorMetadata.timestamp) {
        errorMetadata.timestamp = Date.now();
      }

      return {
        success: false,
        isError: true,
        errors: [
          {
            type: "message",
            message: error.message || "Unknown error",
            stack: error.stack,
          },
        ],
        metadata: errorMetadata,
      };
    }
  }

  /**
   * Xử lý một message đơn lẻ từ webhook payload:
   * 1. Xác định hướng message (inbound/outbound) và tìm channel tương ứng
   * 2. Lấy access token hợp lệ từ channel
   * 3. Trích xuất dữ liệu message từ webhook
   * 4. Tìm hoặc tạo conversation mới
   * 5. Format dữ liệu message cho database
   * 6. Lưu message vào database
   * 7. Chuẩn bị dữ liệu cập nhật conversation
   * 8. Cập nhật conversation với thông tin mới
   * 9. Gửi thông báo real-time qua websocket
   */
  private async processMessage(
    msg: any,
    entryId: string,
    metadata: Record<string, any>,
    webhookLogId?: string,
  ): Promise<{ success: boolean; message?: string }> {
    const clientId = process.env.FACEBOOK_CLIENT_ID;
    // Nếu is_echo là true và app_id matches client_id thì tức là tin nhắn này được gửi từ hệ thống của tôi
    if (
      msg.message?.is_echo === true &&
      msg.message?.app_id &&
      clientId &&
      msg.message?.app_id == clientId
    ) {
      return {
        success: true,
        message: "Skipping echo message with app_id (matches client_id)",
      };
    }

    // Trích xuất sender ID và recipient ID từ message payload
    const senderId = msg.sender?.id;
    const recipientId = msg.recipient?.id;

    // Bước 1: Xác định hướng message (inbound/outbound) và tìm channel tương ứng
    const { direction, channel } = await this.determineDirectionAndChannel(
      senderId,
      entryId,
    );
    if (!channel) {
      throw new Error(
        `Channel not found for senderId=${senderId} or recipientId=${recipientId}`,
      );
    }

    // Bước 2: Lấy access token hợp lệ từ channel (token chưa hết hạn)
    const accessToken = this.getValidAccessToken(channel);
    if (!accessToken) {
      throw new Error(`No valid access token for channel ${channel.id}`);
    }

    // Bước 3: Trích xuất dữ liệu message từ webhook (text, mid, timestamp, psid, pageId)
    const messageData = extractMessageData(msg, direction);
    const { text, mid, date, psid, pageId, referral } = messageData;

    // Set thông tin ban đầu vào metadata object
    metadata.messageId = mid;
    metadata.psid = psid;
    metadata.pageId = pageId;
    metadata.channelId = channel.id;
    metadata.direction = direction;
    metadata.startTime = Date.now();
    metadata.webhookLogId = webhookLogId;

    // Bước 4: Tìm conversation hiện có hoặc tạo mới nếu chưa tồn tại
    // Metadata được set trực tiếp vào object được truyền vào
    const { conversation, userName } = await this.getOrCreateConversation(
      psid,
      pageId,
      accessToken,
      channel,
      mid,
      direction,
      date,
      metadata,
    );

    if (!conversation) {
      metadata.error = `Conversation not found for PSID ${psid}`;
      throw new Error(`Conversation not found for PSID ${psid}`);
    }

    // Bước 5: Format dữ liệu message cho database (sender name, attachments)
    const {
      senderName,
      normalizedAttachments,
      conversationId,
      conversationName,
    } = await this.formatMessageForDatabaseUseCase.execute({
      mid,
      psid,
      direction,
      accessToken,
      referral,
    });

    // Validate các field bắt buộc từ formatMessageForDatabase
    const missingFields: string[] = [];
    if (!senderName || senderName === null || senderName === undefined) {
      missingFields.push("senderName");
    }
    if (
      !conversationId ||
      conversationId === null ||
      conversationId === undefined
    ) {
      missingFields.push("conversationId");
    }
    if (
      !conversationName ||
      conversationName === null ||
      conversationName === undefined
    ) {
      missingFields.push("conversationName");
    }

    if (missingFields.length > 0) {
      throw new Error(
        `Missing required fields from formatMessageForDatabase: ${missingFields.join(", ")}`,
      );
    }

    // Bước 6: Tạo message mới trong database với đầy đủ thông tin
    const newMessage = await this.facebookMessageService.createMessage({
      messageId: mid,
      conversationId: conversation.id,
      channelId: channel.id,
      senderPsid: senderId,
      senderName: senderName,
      message: text,
      attachments: normalizedAttachments,
      templates: referral
        ? [
            {
              type: "referral",
              adId: referral.ad_id,
              source: referral.source,
              postId: referral.ads_context_data?.post_id,
            },
          ]
        : null,
      sentAt: date,
      direction: direction,
    });

    // Bước 7: Chuẩn bị dữ liệu cập nhật cho conversation (snippet, phone numbers, etc.)
    const conversationUpdateData = this.prepareConversationUpdateData(
      text,
      normalizedAttachments,
      direction,
      userName,
      conversation,
      date,
      referral,
    );

    // Bước 7.5: Nếu tin nhắn hiện tại có trích xuất được số điện thoại từ text, enqueue job để tạo telesale task
    // Chỉ kiểm tra số điện thoại được trích xuất từ text hiện tại, không quan tâm số cũ trong conversation
    // Việc kiểm tra số mới/cũ sẽ được xử lý bởi telesale task handler
    if (
      direction === "inbound" &&
      conversationUpdateData.extractedPhoneVariants &&
      conversationUpdateData.extractedPhoneVariants.length > 0
    ) {
      // Sử dụng số điện thoại được trích xuất từ text hiện tại
      const extractedPhoneNumbers = ensurePhoneNumberVariants(
        conversationUpdateData.extractedPhoneVariants,
      );

      // Lấy tất cả số điện thoại trong conversation (để telesale task handler có thể merge và kiểm tra)
      const allPhoneNumbers = conversationUpdateData.phoneNumbers
        ? ensurePhoneNumberVariants(conversationUpdateData.phoneNumbers)
        : extractedPhoneNumbers;

      // Truyền số điện thoại được trích xuất từ text hiện tại
      // Telesale task handler sẽ kiểm tra task đã hoàn tất hay chưa để quyết định tạo mới hay update
      try {
        await this.telesaleProducer.enqueueTelesaleTask({
          webhookLogId: metadata.webhookLogId,
          allPhoneNumbers, // Tất cả số điện thoại trong conversation (để merge với task hiện có nếu có)
          newPhoneNumbers: extractedPhoneNumbers, // Số điện thoại được trích xuất từ text hiện tại
          sourceType: TelesalesTaskSourceType.FACEBOOK_PAGE, // Bắt buộc
          // Metadata với type TelesalesTaskMetadata (tất cả thông tin message đã được chuyển vào đây)
          metadata: {
            messageId: mid, // mid chính là messageId
            channelId: channel.id,
            providerId: channel.providerId,
            providerName: channel.providerName,
            conversationId: conversation.conversationId,
            psid, // PSID đã được chuyển vào metadata
            text,
            senderName: userName,
            receivedAt: date.toISOString(),
          },
        });

        // Thêm thông tin về việc enqueue telesale task vào metadata để log
        if (!metadata.telesaleTask) {
          metadata.telesaleTask = {};
        }
        metadata.telesaleTask.enqueued = true;
        metadata.telesaleTask.phoneCount = extractedPhoneNumbers.length;
        metadata.telesaleTask.phoneNumbers = extractedPhoneNumbers.map(
          (p) => p.national || p.international || p.raw,
        );
        metadata.telesaleTask.webhookLogId = metadata.webhookLogId;
      } catch (error: any) {
        this.logger.error(
          `Failed to enqueue telesale task job: ${error.message}`,
        );
        // Thêm thông tin lỗi vào metadata
        if (!metadata.telesaleTask) {
          metadata.telesaleTask = {};
        }
        metadata.telesaleTask.enqueued = false;
        metadata.telesaleTask.error = error.message;
        // Không throw error để không làm gián đoạn xử lý message
      }
    }

    // Tin nhắn echo không cập nhật unreadCount và isRead
    // Echo từ app mình thì bỏ qua từ trước
    // Echo từ app khác không ảnh hưởng app mình
    if (direction === "outbound" && Boolean(msg.message?.is_echo)) {
      conversationUpdateData.isRead = undefined;
      conversationUpdateData.unreadCount = undefined;
      conversationUpdateData.lastInboundMessageAt = undefined;
      conversationUpdateData.lastMessageAt = undefined;
      conversationUpdateData.phoneNumbers = undefined;
      conversationUpdateData.extractedPhoneVariants = undefined;
      conversationUpdateData.hasNewPhoneNumbers = undefined;
      conversationUpdateData.newPhoneNumbers = undefined;
      conversationUpdateData.newPhoneVariants = undefined;
    }

    // Bước 8: Cập nhật conversation với dữ liệu mới (snippet, lastMessageAt, unreadCount)
    const updatedConversation =
      await this.updateConversationBatchUseCase.execute(conversation.id, {
        ...conversationUpdateData,
        userName: conversationName,
        conversationId,
        isEcho: Boolean(msg.message?.is_echo),
      });

    // Bước 9: Gửi thông báo real-time qua websocket cho các client đang kết nối
    if (direction === "inbound") {
      this.sendSocketNotifications(
        channel.id,
        newMessage,
        updatedConversation,
        msg.message?.is_echo,
        msg.message?.app_id,
      );
    }

    // Track completion time
    metadata.endTime = Date.now();
    metadata.duration = metadata.endTime - metadata.startTime;
    metadata.success = true;

    return { success: true };
  }

  /**
   * Xác định hướng message và tìm channel tương ứng:
   * 1. Thử tìm channel theo recipientId (giả định là inbound message)
   * 2. Nếu không tìm thấy, thử tìm theo senderId (có thể là outbound message)
   * 3. Trả về direction và channel tương ứng
   */
  private async determineDirectionAndChannel(
    senderId: string,
    entryId: string,
  ): Promise<{
    direction: "inbound" | "outbound";
    channel: Channel | undefined;
  }> {
    // Thử tìm channel theo recipientId (giả định đây là inbound message từ user đến page)
    try {
      // Khởi tạo direction mặc định là inbound
      const direction: "inbound" | "outbound" =
        entryId === senderId ? "outbound" : "inbound";
      const channel = await this.getChannelByProviderIdUseCase.execute(
        entryId,
        ChannelProviderEnum.FACEBOOK,
      );
      return { direction, channel };
    } catch {
      return { direction: "inbound", channel: undefined };
    }
  }

  /**
   * Lấy access token hợp lệ từ channel:
   * Tìm trong danh sách accountChannels của channel để lấy token chưa hết hạn
   */
  private getValidAccessToken(channel: Channel): string | undefined {
    // Tìm trong danh sách accountChannels để lấy token có expiresAt chưa hết hạn
    return channel.accountChannels?.find(
      (u: any) => u.expiresAt && new Date(u.expiresAt) > new Date(),
    )?.accessToken;
  }

  /**
   * Tìm conversation hiện có hoặc tạo mới với sync:
   * 1. Kiểm tra conversation đã tồn tại trong database chưa
   * 2. Nếu chưa có, tạo mới và sync toàn bộ message history
   * 3. Nếu đã có, lấy userName từ database
   */
  private async getOrCreateConversation(
    psid: string,
    pageId: string,
    accessToken: string,
    channel: Channel,
    mid: string,
    direction: "inbound" | "outbound",
    date: Date,
    metadata: Record<string, any>,
  ): Promise<{ conversation: any; userName: string | undefined }> {
    // Kiểm tra conversation đã tồn tại trong database chưa
    let conversation = await this.getConversationByPsidUseCase.execute({
      psid: psid,
      channelId: channel.id,
      conversationType: "inbox",
    });

    let userName: string | undefined = undefined;

    if (!conversation) {
      // Nếu chưa có conversation, tạo mới và sync toàn bộ message history
      const result = await this.createNewConversationWithSync(
        psid,
        pageId,
        accessToken,
        channel,
        mid,
        direction,
        date,
        metadata,
      );
      conversation = result.conversation;
      userName = result.userName;

      // Nếu conversation mới được tạo và đã sync thành công, trả về ngay
      if (result.synced) {
        return { conversation, userName };
      }
    } else {
      // Conversation đã tồn tại - lấy userName từ database
      userName = conversation.userName || undefined;
      metadata.conversationExists = true;
    }

    return { conversation, userName };
  }

  /**
   * Tạo conversation mới và sync toàn bộ message history:
   * 1. Lấy thông tin conversation từ Facebook Graph API
   * 2. Trích xuất userName từ participants
   * 3. Lấy profile picture từ Facebook API
   * 4. Tạo conversation mới trong database
   * 5. Sync toàn bộ message history từ Facebook
   * 6. Cập nhật conversation với thông tin từ message cuối cùng
   * 7. Gửi thông báo websocket về việc sync conversation
   */
  private async createNewConversationWithSync(
    psid: string,
    pageId: string,
    accessToken: string,
    channel: Channel,
    mid: string,
    direction: "inbound" | "outbound",
    date: Date,
    metadata: Record<string, any>,
  ): Promise<{
    conversation: any;
    userName: string | undefined;
    synced: boolean;
  }> {
    // Lấy thông tin conversation từ Facebook Graph API với metadata tracking
    // Metadata được set trực tiếp vào object được truyền vào
    const fbConv =
      await this.getConversationsFromFacebookByPageIdUseCase.execute({
        accessToken,
        mid,
        metadata,
      });

    if (!fbConv) {
      // Nếu không tìm thấy conversation trên Facebook, log warning và trả về null
      return {
        conversation: null,
        userName: undefined,
        synced: false,
      };
    }

    // Trích xuất userName từ participants hoặc senders của conversation
    const userName = extractUserNameFromFacebookConversation(
      fbConv,
      psid,
      pageId,
    );

    // Tạo conversation mới trong database với thông tin cơ bản
    const conversation = await this.createOrUpdateConversationUseCase.execute({
      conversationId: fbConv.id,
      psid: psid,
      userName: userName,
      snippet: "",
      unreadCount: 0,
      lastMessageAt: date,
      channelId: channel.id,
      conversationType: "inbox",
      direction: direction,
    });

    if (conversation) {
      // Sync toàn bộ message history từ Facebook về database
      const { synced, lastMessage } =
        await this.syncConversationMessagesUseCase.execute(
          conversation,
          fbConv.id,
          accessToken,
        );

      // Cập nhật conversation với thông tin từ message cuối cùng đã sync
      if (lastMessage) {
        await this.updateConversationAfterSync(
          conversation,
          fbConv,
          lastMessage,
          userName,
          synced,
        );
      }

      return { conversation, userName, synced: true };
    }

    return { conversation: null, userName, synced: false };
  }

  /**
   * Cập nhật conversation sau khi sync message:
   * 1. Tạo snippet từ message cuối cùng đã sync
   * 2. Tính toán unreadCount dựa trên số lượng message đã sync
   * 3. Cập nhật conversation với thông tin mới từ message cuối cùng
   */
  private async updateConversationAfterSync(
    conversation: any,
    fbConv: any,
    lastMessage: any,
    userName: string | undefined,
    synced: number,
  ): Promise<void> {
    // Tạo snippet từ message cuối cùng đã sync (text, attachments, direction, userName)
    const snippet = generateConversationSnippet(
      lastMessage.message,
      lastMessage.normalizedAttachments,
      lastMessage.direction,
      userName,
    );

    // Tính toán unreadCount: nếu có message đã sync thì set 1, không thì 0
    const inboundCount = synced > 0 ? 1 : 0;

    // Cập nhật conversation với thông tin mới từ message cuối cùng đã sync
    await this.upsertConversationUseCase.execute({
      conversationId: fbConv.id,
      psid: conversation.psid,
      userName: userName,
      snippet: snippet,
      unreadCount: lastMessage.direction === "inbound" ? inboundCount : 0,
      direction: lastMessage.direction,
      lastMessageAt: new Date(lastMessage.created_time),
      channelId: conversation.channelId,
    });
  }

  /**
   * Chuẩn bị dữ liệu cập nhật conversation:
   * 1. Tạo snippet từ message text và attachments
   * 2. Trích xuất số điện thoại từ message text
   * 3. Merge số điện thoại mới với số điện thoại hiện có
   * 4. Merge referral mới với referral hiện có
   * 5. Cập nhật lastInboundMessageAt nếu là inbound message
   * 6. Trả về updateData để cập nhật conversation
   */
  private prepareConversationUpdateData(
    text: string,
    normalizedAttachments: any,
    direction: "inbound" | "outbound",
    userName: string | undefined,
    conversation: ConversationEntity,
    date: Date,
    referral?: any, // referral từ Facebook Graph API => Convert sang referral trong conversation entity
  ): {
    snippet?: string;
    lastMessageAt?: Date;
    direction?: "inbound" | "outbound";
    phoneNumbers?: PhoneNumberVariants;
    extractedPhoneVariants?: PhoneNumberVariants; // Số điện thoại được trích xuất từ text hiện tại
    hasNewPhoneNumbers?: boolean;
    newPhoneNumbers?: string[];
    newPhoneVariants?: PhoneNumberVariants; // Thêm variants cho số mới
    referral?: {
      source?: string;
      adId?: string;
      postId?: string;
      createdTime: Date;
    }[];
    lastInboundMessageAt?: Date;
    unreadCount?: number;
    isRead?: boolean;
  } {
    // Tạo snippet từ message text, attachments, direction và userName
    const snippet = generateConversationSnippet(
      text,
      normalizedAttachments,
      direction,
      userName,
    );

    // Chuẩn bị dữ liệu cập nhật cơ bản
    const updateData: {
      snippet?: string;
      lastMessageAt?: Date;
      direction?: "inbound" | "outbound";
      phoneNumbers?: PhoneNumberVariants;
      extractedPhoneVariants?: PhoneNumberVariants;
      hasNewPhoneNumbers?: boolean;
      newPhoneNumbers?: string[];
      newPhoneVariants?: PhoneNumberVariants;
      referral?: {
        source?: string;
        adId?: string;
        postId?: string;
        createdTime: Date;
      }[];
      lastInboundMessageAt?: Date;
      unreadCount?: number;
      isRead?: boolean;
    } = {
      snippet,
      lastMessageAt: date,
      direction,
    };

    if (referral) {
      updateData.referral = [
        {
          adId: referral.ad_id,
          source: referral.source,
          postId: referral.ads_context_data?.post_id,
          createdTime: new Date(referral.created_time),
        },
      ];
    }

    // Nếu message do customer gửi thì check lại số điện thoại
    // Cập nhật lastInboundMessageAt nếu message là inbound (từ user đến page)
    if (direction === "inbound") {
      // Trích xuất số điện thoại từ message text
      const { variants: extractedPhoneVariants, normalized: normalizedPhones } =
        extractPhoneNumbersWithVariants(text);

      // Lưu số điện thoại được trích xuất từ text hiện tại (dùng để kiểm tra có enqueue telesale task không)
      if (extractedPhoneVariants.length > 0) {
        updateData.extractedPhoneVariants = extractedPhoneVariants;
      }

      // Thêm số điện thoại nếu tìm thấy
      if (extractedPhoneVariants.length > 0) {
        // Lấy số điện thoại hiện có từ conversation
        const existingPhoneNumbers = ensurePhoneNumberVariants(
          conversation.phoneNumbers,
        );

        // Tìm số điện thoại mới (chưa có trong conversation) dựa trên international format
        const existingSet = new Set(
          existingPhoneNumbers.map((p) => p.international).filter(Boolean),
        );
        const newPhoneNumbers = normalizedPhones.filter(
          (phone) => !existingSet.has(phone),
        );

        // Merge số điện thoại mới với số điện thoại hiện có
        const mergedPhoneNumbers = mergePhoneNumberVariants(
          existingPhoneNumbers,
          extractedPhoneVariants,
        );
        updateData.phoneNumbers = mergedPhoneNumbers;

        // Set thông tin số điện thoại mới
        updateData.hasNewPhoneNumbers = newPhoneNumbers.length > 0;
        updateData.newPhoneNumbers =
          newPhoneNumbers.length > 0 ? newPhoneNumbers : undefined;

        // Lọc variants cho số mới: chỉ lấy những số có trong newPhoneNumbers (international format)
        if (newPhoneNumbers.length > 0) {
          const newPhoneSet = new Set(newPhoneNumbers);
          const newPhoneVariants: PhoneNumberVariants =
            extractedPhoneVariants.filter((phone) =>
              newPhoneSet.has(phone.international),
            );

          updateData.newPhoneVariants = newPhoneVariants;
        }
      }

      updateData.lastInboundMessageAt = date;
      updateData.unreadCount = conversation.unreadCount + 1;
      updateData.isRead = false;
    }

    return updateData;
  }

  /**
   * Gửi thông báo real-time qua websocket:
   * 1. Kiểm tra nếu message là echo và app_id bằng client_id thì skip notification
   * 2. Tạo roomId cho channel
   * 3. Gửi event new_message cho tất cả client trong room
   * 4. Gửi event conversation_update cho tất cả client trong room
   */
  private sendSocketNotifications(
    channelId: string,
    newMessage: any,
    updatedConversation: any,
    isEcho?: boolean,
    appId?: string,
  ): void {
    // Nếu message là echo và app_id bằng với client_id từ env thì không gửi socket notification
    const clientId = process.env.FACEBOOK_CLIENT_ID;

    if (isEcho === true && appId && clientId && appId == clientId) {
      this.logger.log(
        `Skipping socket notification for echo message with app_id=${appId} (matches client_id)`,
      );
      return;
    }

    // Tạo roomId cho channel để gửi thông báo đến tất cả client đang kết nối
    const roomId = `channel:${channelId}`;

    // Event 1: Gửi thông báo message mới đến tất cả client trong room
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:new_message`,
      newMessage,
    );

    // Event 2: Gửi thông báo conversation đã được cập nhật đến tất cả client trong room
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:conversation_update`,
      updatedConversation,
    );
  }
}
