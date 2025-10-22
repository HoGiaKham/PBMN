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
          const result = await this.processMessage(msg);
          if (result.success) {
            processedCount.success++;
          } else {
            processedCount.skipped++;
          }
        } catch (error) {
          this.logger.error(`Failed to process message: ${error.message}`);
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

  /**
   * Process a single message from webhook payload
   */
  private async processMessage(msg: any): Promise<{ success: boolean }> {
    const senderId = msg.sender?.id;
    const recipientId = msg.recipient?.id;

    // STEP 1: Determine direction and find channel
    const { direction, channel } = await this.determineDirectionAndChannel(senderId, recipientId);
    if (!channel) {
      this.logger.warn(`Channel not found for senderId=${senderId} or recipientId=${recipientId}`);
      return { success: false };
    }

    // STEP 2: Get valid access token
    const accessToken = this.getValidAccessToken(channel);
    if (!accessToken) {
      this.logger.warn(`No valid access token for channel ${channel.id}`);
      return { success: false };
    }

    // STEP 3: Extract message data from webhook
    const messageData = this.extractMessageData(msg, direction);
    const { text, mid, date, psid, pageId } = messageData;

    // STEP 4: Get or create conversation
    const { conversation, userName } = await this.getOrCreateConversation(
      psid,
      pageId,
      accessToken,
      channel,
      direction,
      date,
    );

    if (!conversation) {
      this.logger.warn(`Conversation not found for PSID ${psid}`);
      return { success: false };
    }

    // STEP 5: Format message data for database
    const formattedMessage = await this.formatMessageForDatabase(
      mid,
      text,
      accessToken,
    );

    // STEP 6: Create message in database
    const newMessage = await this.facebookMessageService.createMessage({
      messageId: `${mid}`,
      conversationId: conversation.id,
      channelId: channel.id,
      senderPsid: senderId,
      senderName: formattedMessage.senderName,
      message: text,
      attachments: formattedMessage.normalizedAttachments,
      sentAt: date,
      direction: direction,
    });

    // STEP 7: Prepare conversation update data
    const conversationUpdateData = this.prepareConversationUpdateData(
      text,
      formattedMessage.normalizedAttachments,
      direction,
      userName,
      conversation,
      date,
    );

    // STEP 8: Update conversation with all data
    const updatedConversation = await this.facebookConversationService.updateConversationBatch(
      conversation.id,
      conversationUpdateData,
    );

    // STEP 9: Send socket notifications
    this.sendSocketNotifications(channel.id, newMessage, updatedConversation);

    return { success: true };
  }

  /**
   * Determine message direction and find corresponding channel
   */
  private async determineDirectionAndChannel(
    senderId: string,
    recipientId: string,
  ): Promise<{ direction: "inbound" | "outbound"; channel: Channel | undefined }> {
    let direction: "inbound" | "outbound" = "inbound";
    let channel: Channel | undefined;

    // Try to find channel by recipientId (assume inbound)
    try {
      channel = await this.channelsService.getByProviderId(
        recipientId,
        ChannelProviderEnum.FACEBOOK,
      );
    } catch {
      // If not found, try senderId (outbound)
      try {
        direction = "outbound";
        channel = await this.channelsService.getByProviderId(
          senderId,
          ChannelProviderEnum.FACEBOOK,
        );
      } catch {
        // Channel not found
        return { direction: "inbound", channel: undefined };
      }
    }

    return { direction, channel };
  }

  /**
   * Get valid access token from channel
   */
  private getValidAccessToken(channel: Channel): string | undefined {
    return channel.accountChannels?.find(
      (u: any) => u.expiresAt && new Date(u.expiresAt) > new Date(),
    )?.accessToken;
  }

  /**
   * Extract message data from webhook payload
   */
  private extractMessageData(
    msg: any,
    direction: "inbound" | "outbound",
  ): {
    text: string;
    mid: string;
    date: Date;
    psid: string;
    pageId: string;
  } {
    const senderId = msg.sender?.id;
    const recipientId = msg.recipient?.id;
    const text = msg.message?.text;
    const mid = msg.message?.mid;
    const timestamp = msg.timestamp;
    const date = new Date(timestamp);

    // Determine PSID (user) and PageID based on direction
    const psid = direction === "inbound" ? senderId : recipientId;
    const pageId = direction === "inbound" ? recipientId : senderId;

    return { text, mid, date, psid, pageId };
  }

  /**
   * Get existing conversation or create new one with sync
   */
  private async getOrCreateConversation(
    psid: string,
    pageId: string,
    accessToken: string,
    channel: Channel,
    direction: "inbound" | "outbound",
    date: Date,
  ): Promise<{ conversation: any; userName: string | undefined }> {
    // Check if conversation exists
    let conversation = await this.facebookConversationService.getByPsid(psid);
    let userName: string | undefined = undefined;

    if (!conversation) {
      // Create new conversation with sync
      const result = await this.createNewConversationWithSync(
        psid,
        pageId,
        accessToken,
        channel,
        direction,
        date,
      );
      conversation = result.conversation;
      userName = result.userName;

      // If new conversation was created and synced, return early
      if (result.synced) {
        return { conversation, userName };
      }
    } else {
      // Existing conversation - get userName from DB
      userName = conversation.userName || undefined;
    }

    return { conversation, userName };
  }

  /**
   * Create new conversation and sync all messages
   */
  private async createNewConversationWithSync(
    psid: string,
    pageId: string,
    accessToken: string,
    channel: Channel,
    direction: "inbound" | "outbound",
    date: Date,
  ): Promise<{ conversation: any; userName: string | undefined; synced: boolean }> {
    // Get conversation info from Facebook Graph API
    const fbConv = await this.facebookConversationService.getConversationsFromFacebookByPageId(
      pageId,
      accessToken,
      psid,
    );

    if (!fbConv) {
      this.logger.warn(`Facebook conversation not found for PSID ${psid}`);
      return { conversation: null, userName: undefined, synced: false };
    }

    // Extract userName from participants or senders
    const userName = this.extractUserNameFromFacebookConversation(fbConv, psid, pageId);

    // Create new conversation in DB
    const conversation = await this.facebookConversationService.createOrUpdateConversation({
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
      // Sync all message history for new conversation
      const { synced, lastMessage } = await this.facebookMessageService.syncConversationMessagesInternal(
        conversation,
        fbConv.id,
        accessToken,
      );

      // Update conversation with info from last synced message
      if (lastMessage) {
        await this.updateConversationAfterSync(
          conversation,
          fbConv,
          lastMessage,
          userName,
          synced,
        );
      }

      // Send socket notification about synced conversation
      this.sendConversationSyncedNotification(channel.id, conversation.id, synced);

      return { conversation, userName, synced: true };
    }

    return { conversation: null, userName, synced: false };
  }

  /**
   * Extract user name from Facebook conversation data
   */
  private extractUserNameFromFacebookConversation(
    fbConv: any,
    psid: string,
    pageId: string,
  ): string | undefined {
    const participants = fbConv.participants?.data || [];
    const senders = fbConv.senders?.data || [];

    const userParticipant =
      participants.find((p: any) => p.id === psid) ||
      participants.find((p: any) => p.id !== pageId);

    return (
      userParticipant?.name ||
      senders.find((s: any) => s.id === psid)?.name ||
      undefined
    );
  }

  /**
   * Update conversation after message sync
   */
  private async updateConversationAfterSync(
    conversation: any,
    fbConv: any,
    lastMessage: any,
    userName: string | undefined,
    synced: number,
  ): Promise<void> {
    const snippet = generateConversationSnippet(
      lastMessage.message,
      lastMessage.normalizedAttachments,
      lastMessage.direction,
      userName,
    );

    const inboundCount = synced > 0 ? 1 : 0;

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
   * Format message data for database storage
   */
  private async formatMessageForDatabase(
    mid: string,
    text: string,
    accessToken: string,
  ): Promise<{ senderName: string | undefined; normalizedAttachments: any }> {
    let senderName: string | undefined = undefined;
    let normalizedAttachments: any = undefined;

    try {
      // Get message details from Facebook API
      const fbMessage = await this.facebookMessageService.getMessageFromFacebook(
        mid,
        accessToken,
      );

      // Extract sender name from Facebook message
      senderName = fbMessage.from?.name || undefined;

      // Normalize attachments
      if (fbMessage.attachments) {
        normalizedAttachments = this.facebookMessageService.normalizeFacebookAttachments(
          fbMessage.attachments,
        );
      }

      // Handle sticker separately
      if (fbMessage.sticker) {
        normalizedAttachments = this.normalizeStickerAttachment(
          fbMessage.sticker,
          fbMessage.id,
          normalizedAttachments,
        );
      }
    } catch (error) {
      this.logger.error('Failed to fetch message from Facebook:', error);
      // Fallback to webhook data
      senderName = undefined; // Will be handled by caller
    }

    return { senderName, normalizedAttachments };
  }

  /**
   * Normalize sticker attachment
   */
  private normalizeStickerAttachment(
    sticker: any,
    messageId: string,
    existingAttachments: any,
  ): any {
    if (!existingAttachments) {
      existingAttachments = { data: [] };
    }

    existingAttachments.data.push({
      id: `sticker_${messageId}`,
      type: "sticker",
      size: null,
      url: typeof sticker === "string" ? sticker : sticker.url,
      mimeType: "image/png",
      name: null,
    });

    return existingAttachments;
  }

  /**
   * Prepare conversation update data
   */
  private prepareConversationUpdateData(
    text: string,
    normalizedAttachments: any,
    direction: "inbound" | "outbound",
    userName: string | undefined,
    conversation: any,
    date: Date,
  ): any {
    // Calculate snippet
    const snippet = generateConversationSnippet(
      text,
      normalizedAttachments,
      direction,
      userName,
    );

    // Extract phone numbers
    const phoneNumbers = this.facebookConversationService.extractPhoneNumbers(text);

    // Prepare update data
    const updateData: any = {
      snippet,
      lastMessageAt: date,
      direction,
    };

    // Add phone numbers if found
    if (phoneNumbers.length > 0) {
      const existingPhoneNumbers = conversation.phoneNumbers || [];
      const mergedPhoneNumbers = [...new Set([...existingPhoneNumbers, ...phoneNumbers])];
      updateData.phoneNumbers = mergedPhoneNumbers;
    }

    // Update lastInboundMessageAt if message is inbound
    if (direction === "inbound") {
      updateData.lastInboundMessageAt = date;
    }

    return updateData;
  }

  /**
   * Send socket notifications
   */
  private sendSocketNotifications(
    channelId: number,
    newMessage: any,
    updatedConversation: any,
  ): void {
    const roomId = `channel:${channelId}`;

    // Event 1: new_message
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:new_message`,
      newMessage,
    );

    // Event 2: conversation_update
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:conversation_update`,
      updatedConversation,
    );
  }

  /**
   * Send conversation synced notification
   */
  private sendConversationSyncedNotification(
    channelId: number,
    conversationId: number,
    syncedCount: number,
  ): void {
    const roomId = `channel:${channelId}`;
    this.notificationGateway.sendToGroup(
      roomId,
      `channel:${channelId}:conversation_synced`,
      { conversationId, syncedCount },
    );
  }
}
