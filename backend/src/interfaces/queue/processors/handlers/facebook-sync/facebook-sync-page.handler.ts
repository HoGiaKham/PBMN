import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { ChannelsService } from "src/domains/channels/channels.service";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import { ChannelSyncStatusEnum } from "src/domains/channels/types/enums/channel-sync-status.enum";
import { FacebookConversationService } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.service";
import { FacebookPagesService } from "src/domains/facebook-domain/facebook-pages/facebook-pages.service";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { SyncPageJob } from "../../../interfaces/facebook-sync-jobs";
import { IJobHandler } from "../../../interfaces/job-handler.interface";

@Injectable()
export class FacebookSyncPageHandler implements IJobHandler<SyncPageJob> {
  private readonly logger = new Logger(FacebookSyncPageHandler.name);
  readonly key = JOBS.SYNC_PAGE;

  constructor(
    private readonly http: HttpService,
    private readonly facebookConversationService: FacebookConversationService,
    private readonly facebookPagesService: FacebookPagesService,
    private readonly notificationGateway: NotificationGateway,
    private readonly channelService: ChannelsService,
  ) {}

  /**
   * Handle page synchronization job
   * This job is triggered after connecting a Facebook page to sync conversations
   */
  async handle(job: Job<SyncPageJob>) {
    const { userId, accountId, channelId, page, accessToken } = job.data;
    const pageId = page.id;
    this.logger.log(
      `[SyncPageHandler] Starting conversation sync for pageId=${pageId}, channelId=${channelId}`,
    );

    try {
      // Emit SYNCING status immediately to update UI
      this.emitSyncStatusUpdate(
        userId,
        channelId,
        pageId,
        ChannelSyncStatusEnum.SYNCING,
        "Đang đồng bộ dữ liệu...",
      );

      // Update database sync status to SYNCING
      await this.updateSyncStatus(
        userId,
        accountId,
        channelId,
        ChannelSyncStatusEnum.SYNCING,
        "Đang đồng bộ dữ liệu...",
      );

      // Sync conversations from Facebook API
      await this.syncPageConversations(
        userId,
        channelId,
        accountId,
        pageId,
        accessToken,
      );

      // Update sync status to SUCCESS when synchronization completes successfully
      await this.updateSyncStatus(
        userId,
        accountId,
        channelId,
        ChannelSyncStatusEnum.SUCCESS,
        "Đồng bộ thành công",
      );

      // Emit WebSocket event for real-time UI update
      this.emitSyncStatusUpdate(
        userId,
        channelId,
        pageId,
        ChannelSyncStatusEnum.SUCCESS,
        "Đồng bộ thành công",
      );

      this.logger.log(
        `[SyncPageHandler] Successfully synced conversations for pageId=${pageId}`,
      );
      return { ok: true, pageId };
    } catch (error) {
      // Update sync status to FAILED when error occurs
      await this.updateSyncStatus(
        userId,
        accountId,
        channelId,
        ChannelSyncStatusEnum.FAILED,
        `Đồng bộ thất bại: ${error.message}`,
      );

      // Emit WebSocket event for real-time UI update
      this.emitSyncStatusUpdate(
        userId,
        channelId,
        pageId,
        ChannelSyncStatusEnum.FAILED,
        `Đồng bộ thất bại: ${error.message}`,
      );

      this.logger.error(
        `[SyncPageHandler] Failed to sync page ${pageId}: ${error.message}`,
        error.stack,
      );
      // Re-throw error so BullMQ knows the job failed
      throw error;
    }
  }

  /**
   * Update sync status for account channel
   * Catches any errors during update to prevent job failure
   */
  private async updateSyncStatus(
    userId: number,
    accountId: number,
    channelId: number,
    status: ChannelSyncStatusEnum,
    message: string,
  ) {
    try {
      await this.facebookPagesService.updateSyncStatus(
        userId,
        accountId,
        channelId,
        status,
        message,
      );
      this.logger.log(
        `[SyncPageHandler] Updated sync status for channelId=${channelId} to ${status}`,
      );
    } catch (error) {
      this.logger.error(
        `[SyncPageHandler] Failed to update sync status for channelId=${channelId}: ${error.message}`,
      );
    }
  }

  /**
   * Emit sync status update via WebSocket for real-time UI updates
   * Catches any errors to prevent job failure
   */
  private emitSyncStatusUpdate(
    userId: number,
    channelId: number,
    pageId: string,
    syncStatus: ChannelSyncStatusEnum,
    syncMessage: string,
  ) {
    try {
      this.notificationGateway.sendToUser(userId, "facebook:sync-status", {
        channelId,
        pageId,
        syncStatus,
        syncMessage,
        lastSyncedAt: new Date(),
      });
    } catch (error) {
      this.logger.error(
        `[SyncPageHandler] Failed to emit sync status update: ${error.message}`,
      );
    }
  }

  /**
   * Sync conversations from Facebook Page with incremental sync
   * Only fetches conversations newer than lastSyncedAt
   * Stops when reaching conversations older than lastSyncedAt
   */
  private async syncPageConversations(
    userId: number,
    channelId: number,
    accountId: number,
    pageId: string,
    accessToken: string,
  ) {
    const fields = "id,snippet,unread_count,updated_time,participants";
    const url = `${FACEBOOK_GRAPH_API_URL}/${pageId}/conversations`;

    try {
      let nextUrl: string | null =
        `${url}?fields=${fields}&limit=50&access_token=${accessToken}`;

      // Get channel information and lastSyncedAt before processing
      const channel = await this.channelService.getByProviderId(
        pageId,
        ChannelProviderEnum.FACEBOOK,
      );
      
      if (!channel) {
        const errorMsg = `No channel found for pageId=${pageId}`;
        this.logger.warn(`[SyncPageHandler] ${errorMsg}`);
        throw new Error(errorMsg);
      }

      const lastSyncedAt = channel.lastSyncedAt;
      const isInitialSync = !lastSyncedAt;

      this.logger.log(
        `[SyncPageHandler] Starting ${isInitialSync ? "initial" : "incremental"} sync for pageId=${pageId}` +
        (lastSyncedAt ? `, lastSyncedAt=${lastSyncedAt.toISOString()}` : ""),
      );

      let totalSynced = 0;
      // let shouldContinue = true;

      // Paginate through conversations
      while (nextUrl 
        // && shouldContinue
      ) {
        const { data } = await this.http.axiosRef.get(nextUrl);
        const conversations = data?.data ?? [];
        
        if (conversations.length === 0) {
          this.logger.log(
            `[SyncPageHandler] No more conversations to sync for pageId=${pageId}`,
          );
          break;
        }

        // Check if we should stop based on lastSyncedAt (incremental sync)
        // if (!isInitialSync && conversations.length > 0) {
        //   const lastConvInBatch = conversations[conversations.length - 1];
        //   const lastConvTime = lastConvInBatch.updated_time 
        //     ? new Date(lastConvInBatch.updated_time)
        //     : null;

        //   // If the last conversation in batch is older than lastSyncedAt, stop
        //   if (lastConvTime && lastConvTime <= lastSyncedAt) {
        //     this.logger.log(
        //       `[SyncPageHandler] Reached conversations older than lastSyncedAt (${lastConvTime.toISOString()} <= ${lastSyncedAt.toISOString()}). Stopping sync.`,
        //     );
            
        //     // Filter to only include conversations newer than lastSyncedAt
        //     const newConversations = conversations.filter((conv: any) => {
        //       const convTime = conv.updated_time ? new Date(conv.updated_time) : null;
        //       return convTime && convTime > lastSyncedAt;
        //     });

        //     // Process filtered conversations and stop
        //     if (newConversations.length > 0) {
        //       await this.processAndUpsertConversations(
        //         newConversations,
        //         pageId,
        //         channel.id,
        //         accessToken,
        //       );
        //       totalSynced += newConversations.length;
        //     }

        //     shouldContinue = false;
        //     break;
        //   }
        // }

        // Process all conversations in this batch
        await this.processAndUpsertConversations(
          conversations,
          pageId,
          channel.id,
          accessToken,
        );
        totalSynced += conversations.length;

        nextUrl = data.paging?.next ?? null;
      }

      this.logger.log(
        `[SyncPageHandler] Successfully synced ${totalSynced} conversations for pageId=${pageId}`,
      );
    } catch (error) {
      this.logger.error(
        `[SyncPageHandler] Failed to sync conversations for pageId=${pageId}: ${error.message}`,
        error.stack,
      );
      
      // Re-throw error to be handled by main handler
      throw error;
    }
  }

  /**
   * Process and upsert conversations into database
   * Maps Facebook conversation data to our schema and batch upserts
   */
  private async processAndUpsertConversations(
    conversations: any[],
    pageId: string,
    channelId: number,
    accessToken: string,
  ) {
    // Map Facebook conversation data to our database schema
    const mapped = conversations
      .map((conv: any) => {
        const participants = conv.participants?.data ?? [];
        const userParticipant = participants.find(
          (p: any) => p.id !== pageId,
        );

        // Skip conversations without valid user participant
        if (!userParticipant?.id) return null;

        return {
          conversationId: conv.id,
          psid: userParticipant.id,
          userName: userParticipant.name,
          snippet: conv.snippet,
          unreadCount: conv.unread_count || 0,
          lastMessageAt: conv.updated_time
            ? new Date(conv.updated_time)
            : undefined,
          channelId: channelId,
        };
      })
      .filter(Boolean) as any[];

    if (mapped.length === 0) return;

    // Fetch profile pictures for all PSIDs in batch
    const psids = mapped.map((conv) => conv.psid);
    const profilePictures = await this.fetchProfilePicturesBatch(
      psids,
      accessToken,
    );

    // Add profile pictures to conversations
    const conversationsWithPictures = mapped.map((conv) => ({
      ...conv,
      profilePictureUrl: profilePictures[conv.psid] || null,
    }));

    // Batch upsert conversations
    await this.facebookConversationService.upsertMany(conversationsWithPictures);
    this.logger.log(
      `[SyncPageHandler] Upserted ${conversationsWithPictures.length} conversations for pageId=${pageId}`,
    );
  }

  /**
   * Fetch profile pictures for multiple PSIDs using Facebook Batch API
   * Returns a map of PSID -> profile picture URL
   */
  private async fetchProfilePicturesBatch(
    psids: string[],
    accessToken: string,
  ): Promise<Record<string, string>> {
    if (psids.length === 0) return {};

    try {
      // Facebook batch API supports up to 50 requests per batch
      const batchSize = 50;
      const results: Record<string, string> = {};

      // Process in batches of 50
      for (let i = 0; i < psids.length; i += batchSize) {
        const batchPsids = psids.slice(i, i + batchSize);
        
        // Create batch requests
        const batchRequests = batchPsids.map((psid) => ({
          method: "GET",
          relative_url: `${psid}?fields=profile_pic`,
        }));

        // Send batch request
        const { data } = await this.http.axiosRef.post(
          `${FACEBOOK_GRAPH_API_URL}`,
          {
            access_token: accessToken,
            batch: JSON.stringify(batchRequests),
          },
        );

        // Parse batch response
        if (Array.isArray(data)) {
          data.forEach((response: any, index: number) => {
            if (response.code === 200) {
              try {
                const body = JSON.parse(response.body);
                const psid = batchPsids[index];
                const pictureUrl = body?.profile_pic;
                if (pictureUrl) {
                  results[psid] = pictureUrl;
                }
              } catch (error) {
                this.logger.warn(
                  `[SyncPageHandler] Failed to parse profile picture response for PSID ${batchPsids[index]}: ${error.message}`,
                );
              }
            }
          });
        }
      }

      this.logger.log(
        `[SyncPageHandler] Fetched ${Object.keys(results).length} profile pictures out of ${psids.length} PSIDs`,
      );
      return results;
    } catch (error) {
      this.logger.error(
        `[SyncPageHandler] Failed to fetch profile pictures batch: ${error.message}`,
        error.stack,
      );
      // Return empty map on error, conversations will be saved without pictures
      return {};
    }
  }
}
