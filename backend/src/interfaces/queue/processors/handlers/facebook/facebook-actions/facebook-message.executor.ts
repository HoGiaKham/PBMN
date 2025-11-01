import { Injectable, Logger } from "@nestjs/common";
import {
  extractMessageData,
  extractPhoneNumbers,
  extractUserNameFromFacebookConversation,
} from "src/common/helper/extract-message-webhook.helper";
import { generateConversationSnippet } from "src/common/helper/generate-conversation-snippet.helper";
import { ChannelsService } from "src/domains/channels/channels.service";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { FacebookConversationService } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.service";
import { FacebookMessageService } from "src/domains/facebook-domain/facebook-messages/facebook-message.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { FACEBOOK_ACTIONS } from "src/shared/value-objects/queue.constants";
import { IFacebookActionExecutor } from "./facebook-action-executor.interface";
import { FacebookConversationEntity } from "src/domains/facebook-domain/facebook-conversations/entities/facebook-conversation.entity";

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
  async execute(payload: any): Promise<HttpResult> {
    // Kiểm tra loại object từ Facebook webhook payload - chỉ chấp nhận "page"
    const object = payload?.object;
    const webhookLogId = payload?.webhookLogId;
     
    if (object !== "page")
      return { success: false, message: "Invalid object type" };

    // Khởi tạo counter để đếm số lượng message xử lý thành công/thất bại/bỏ qua
    const processedCount = { success: 0, skipped: 0, failed: 0 };

    // Duyệt qua tất cả entry từ webhook payload (mỗi entry chứa nhiều messaging events)
    for (const entry of payload?.entry || []) {
      // Duyệt qua từng messaging event trong entry
      for (const msg of entry?.messaging || []) {
        try {
          // Xử lý từng message riêng lẻ
          const result = await this.processMessage(msg, webhookLogId);
          if (result.success) {
            // Tăng counter nếu xử lý thành công
            processedCount.success++;
          } else {
            // Tăng counter nếu bỏ qua (channel không tìm thấy, token không hợp lệ)
            processedCount.skipped++;
          }
        } catch (error) {
          // Log lỗi và tăng counter thất bại nếu có exception
          this.logger.error(`Failed to process message: ${error.message}`);
          processedCount.failed++;
        }
      }
    }

    // Log kết quả tổng hợp việc xử lý messages
    this.logger.log(
      `Message processed: ${processedCount.success} success, ${processedCount.skipped} skipped, ${processedCount.failed} failed`,
    );

    // Trả về kết quả với thông tin tổng hợp
    return {
      success: true,
      message: `Processed ${processedCount.success}/${processedCount.success + processedCount.failed + processedCount.skipped} messages`,
    };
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
  private async processMessage(msg: any, webhookLogId: number): Promise<{ success: boolean }> {
    console.log("webhookLogId", webhookLogId);
    // Trích xuất sender ID và recipient ID từ message payload
    const senderId = msg.sender?.id;
    const recipientId = msg.recipient?.id;

    // Bước 1: Xác định hướng message (inbound/outbound) và tìm channel tương ứng
    const { direction, channel } = await this.determineDirectionAndChannel(
      senderId,
      recipientId,
    );
    if (!channel) {
      // Nếu không tìm thấy channel, log warning và bỏ qua message
      this.logger.warn(
        `Channel not found for senderId=${senderId} or recipientId=${recipientId}`,
      );
      return { success: false };
    }

    // Bước 2: Lấy access token hợp lệ từ channel (token chưa hết hạn)
    const accessToken = this.getValidAccessToken(channel);
    if (!accessToken) {
      // Nếu không có token hợp lệ, log warning và bỏ qua message
      this.logger.warn(`No valid access token for channel ${channel.id}`);
      return { success: false };
    }

    // Bước 3: Trích xuất dữ liệu message từ webhook (text, mid, timestamp, psid, pageId)
    const messageData = extractMessageData(msg, direction);
    const { text, mid, date, psid, pageId } = messageData;

    // Bước 4: Tìm conversation hiện có hoặc tạo mới nếu chưa tồn tại
    const { conversation, userName } = await this.getOrCreateConversation(
      psid,
      pageId,
      accessToken,
      channel,
      mid,
      direction,
      date,
    );

    if (!conversation) {
      // Nếu không tìm thấy hoặc tạo được conversation, log warning và bỏ qua
      this.logger.warn(`Conversation not found for PSID ${psid}`);
      return { success: false };
    }

    // Bước 5: Format dữ liệu message cho database (sender name, attachments)
    const { senderName, normalizedAttachments } =
      await this.facebookMessageService.formatMessageForDatabase(
        mid,
        accessToken,
      );

    if (psid === '31162150236761954') { 
      console.log("normalizedAttachments", normalizedAttachments);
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
    );

    // Bước 8: Cập nhật conversation với dữ liệu mới (snippet, lastMessageAt, unreadCount)
    const updatedConversation =
      await this.facebookConversationService.updateConversationBatch(
        conversation.id,
        conversationUpdateData,
      );

    // Bước 9: Gửi thông báo real-time qua websocket cho các client đang kết nối
    this.sendSocketNotifications(channel.id, newMessage, updatedConversation);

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
    recipientId: string,
  ): Promise<{
    direction: "inbound" | "outbound";
    channel: Channel | undefined;
  }> {
    // Khởi tạo direction mặc định là inbound
    let direction: "inbound" | "outbound" = "inbound";
    let channel: Channel | undefined;

    // Thử tìm channel theo recipientId (giả định đây là inbound message từ user đến page)
    try {
      channel = await this.channelsService.getByProviderId(
        recipientId,
        ChannelProviderEnum.FACEBOOK,
      );
    } catch {
      // Nếu không tìm thấy channel theo recipientId, thử tìm theo senderId (có thể là outbound message từ page đến user)
      try {
        direction = "outbound";
        channel = await this.channelsService.getByProviderId(
          senderId,
          ChannelProviderEnum.FACEBOOK,
        );
      } catch {
        // Nếu không tìm thấy channel theo cả hai cách, trả về undefined
        return { direction: "inbound", channel: undefined };
      }
    }

    return { direction, channel };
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
  ): Promise<{ conversation: any; userName: string | undefined }> {
    // Kiểm tra conversation đã tồn tại trong database chưa
    let conversation = await this.facebookConversationService.getByPsid(psid);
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
  ): Promise<{
    conversation: any;
    userName: string | undefined;
    synced: boolean;
  }> {
    // Lấy thông tin conversation từ Facebook Graph API
    const fbConv =
      await this.facebookConversationService.getConversationsFromFacebookByPageId(
        { accessToken, mid },
      );

    if (!fbConv) {
      // Nếu không tìm thấy conversation trên Facebook, log warning và trả về null
      this.logger.warn(`Facebook conversation not found for PSID ${psid}`);
      return { conversation: null, userName: undefined, synced: false };
    }

    // Trích xuất userName từ participants hoặc senders của conversation
    const userName = extractUserNameFromFacebookConversation(
      fbConv,
      psid,
      pageId,
    );

    // Tạo conversation mới trong database với thông tin cơ bản
    const conversation =
      await this.facebookConversationService.createOrUpdateConversation({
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
        await this.facebookMessageService.syncConversationMessagesInternal(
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
    await this.facebookConversationService.upsertConversation({
      conversationId: fbConv.id,
      psid: conversation.psid,
      userName: userName,
      snippet: snippet,
      unreadCount: lastMessage.direction === "inbound" ? inboundCount : 0,
      lastMessageAt: new Date(lastMessage.created_time),
      channelId: conversation.channelId,
    });
  }

  /**
   * Chuẩn bị dữ liệu cập nhật conversation:
   * 1. Tạo snippet từ message text và attachments
   * 2. Trích xuất số điện thoại từ message text
   * 3. Merge số điện thoại mới với số điện thoại hiện có
   * 4. Cập nhật lastInboundMessageAt nếu là inbound message
   * 5. Trả về updateData để cập nhật conversation
   */
  private prepareConversationUpdateData(
    text: string,
    normalizedAttachments: any,
    direction: "inbound" | "outbound",
    userName: string | undefined,
    conversation: FacebookConversationEntity,
    date: Date,
  ): {
    snippet?: string;
    lastMessageAt?: Date;
    direction?: "inbound" | "outbound";
    phoneNumbers?: string[];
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

    // Trích xuất số điện thoại từ message text
    const phoneNumbers = extractPhoneNumbers(text);

    // Chuẩn bị dữ liệu cập nhật cơ bản
    const updateData: {
      snippet?: string;
      lastMessageAt?: Date;
      direction?: "inbound" | "outbound";
      phoneNumbers?: string[];
      lastInboundMessageAt?: Date;
      unreadCount?: number;
      isRead?: boolean;
    } = {
      snippet,
      lastMessageAt: date,
      direction,
    };

    // Thêm số điện thoại nếu tìm thấy
    if (phoneNumbers.length > 0) {
      // Lấy số điện thoại hiện có từ conversation
      const existingPhoneNumbers = conversation.phoneNumbers || [];
      // Merge số điện thoại mới với số điện thoại hiện có và loại bỏ duplicate
      const mergedPhoneNumbers = [
        ...new Set([...existingPhoneNumbers, ...phoneNumbers]),
      ];
      updateData.phoneNumbers = mergedPhoneNumbers;
    }

    // Cập nhật lastInboundMessageAt nếu message là inbound (từ user đến page)
    if (direction === "inbound") {
      updateData.lastInboundMessageAt = date;
      updateData.unreadCount = conversation.unreadCount + 1;
      updateData.isRead = false;
    }

    return updateData;
  }

  /**
   * Gửi thông báo real-time qua websocket:
   * 1. Tạo roomId cho channel
   * 2. Gửi event new_message cho tất cả client trong room
   * 3. Gửi event conversation_update cho tất cả client trong room
   */
  private sendSocketNotifications(
    channelId: number,
    newMessage: any,
    updatedConversation: any,
  ): void {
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
