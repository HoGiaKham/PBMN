import { HttpService } from "@nestjs/axios";
import { Inject, Injectable, Logger } from "@nestjs/common";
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
import {
  ChannelSyncLogRepositoryToken,
  IChannelSyncLogRepository,
} from "src/domains/channels/repositories/channel-sync-log.repository.interface";
import {
  SyncLogStatus,
  ChannelSyncLogEntity,
} from "src/domains/channels/entities/channel-sync-log.entity";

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
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  /**
   * Handle page synchronization job
   * This job is triggered after connecting a Facebook page to sync conversations
   * Supports resuming from checkpoint if job was interrupted
   */
  async handle(job: Job<SyncPageJob>) {
    const { userId, accountId, channelId, page, accessToken } = job.data;
    const pageId = page.id;
    const startTime = new Date();

    this.logger.log(
      `[SyncPageHandler] Starting conversation sync for pageId=${pageId}, channelId=${channelId}, attempt=${job.attemptsMade + 1}`,
    );

    // Check for existing PROCESSING log to resume from checkpoint
    let syncLog = await this.findResumableSyncLog(channelId);
    let resumeFromUrl: string | null = null;
    let initialSuccessCount = 0;
    let initialFailedCount = 0;

    if (syncLog && job.attemptsMade > 0) {
      // This is a retry - try to resume from checkpoint
      resumeFromUrl = syncLog.lastProcessedUrl || null;
      initialSuccessCount = syncLog.successCount || 0;
      initialFailedCount = syncLog.failedCount || 0;

      this.logger.log(
        `[SyncPageHandler] Resuming sync from checkpoint for channelId=${channelId}, progress: ${initialSuccessCount} success, ${initialFailedCount} failed`,
      );

      // Update log to show we're continuing
      await this.syncLogRepo.update(syncLog.id, {
        message: `Tiếp tục đồng bộ từ lần trước... (${initialSuccessCount} thành công, ${initialFailedCount} thất bại)`,
      });
    } else {
      // Create new sync log
      syncLog = await this.syncLogRepo.create({
        channelId,
        accountId,
        status: SyncLogStatus.PROCESSING,
        message: "Đang đồng bộ dữ liệu...",
        startedAt: startTime,
        successCount: 0,
        failedCount: 0,
      });
    }

    try {
      // Emit SYNCING status immediately to update UI
      this.emitSyncStatusUpdate(
        userId,
        channelId,
        pageId,
        ChannelSyncStatusEnum.SYNCING,
      );

      // Update database sync status to SYNCING
      await this.updateSyncStatus(
        userId,
        accountId,
        channelId,
        ChannelSyncStatusEnum.SYNCING,
      );

      // Sync conversations from Facebook API - returns sync stats
      const { successCount, failedCount, errors } =
        await this.syncPageConversations(
          userId,
          channelId,
          accountId,
          pageId,
          accessToken,
          syncLog.id,
          resumeFromUrl,
          initialSuccessCount,
          initialFailedCount,
        );

      // Determine final status based on results
      let finalStatus: ChannelSyncStatusEnum;
      let logStatus: SyncLogStatus;

      if (failedCount === 0) {
        finalStatus = ChannelSyncStatusEnum.SUCCESS;
        logStatus = SyncLogStatus.SUCCESS;
      } else if (successCount > 0) {
        finalStatus = ChannelSyncStatusEnum.PARTIAL_ERROR;
        logStatus = SyncLogStatus.PARTIAL;
      } else {
        finalStatus = ChannelSyncStatusEnum.FAILED;
        logStatus = SyncLogStatus.FAILED;
      }

      // Update sync log with results and errors
      await this.syncLogRepo.update(syncLog.id, {
        status: logStatus,
        successCount,
        failedCount,
        completedAt: new Date(),
        message: `Đồng bộ ${successCount} conversations thành công${failedCount > 0 ? `, ${failedCount} thất bại` : ""}`,
        // Lưu errors vào responseData để có thể review và retry
        responseData:
          errors.length > 0
            ? { errors, totalErrors: errors.length }
            : undefined,
        // Nếu có lỗi, lấy URL đầu tiên để có thể retry
        failedUrl:
          errors.length > 0 && errors[0].url ? errors[0].url : undefined,
      });

      // Log errors để dễ debug
      if (errors.length > 0) {
        this.logger.warn(
          `[SyncPageHandler] Sync completed with errors for pageId=${pageId}`,
        );
      }

      // Update channel sync status
      await this.updateSyncStatus(userId, accountId, channelId, finalStatus);

      // Emit WebSocket event for real-time UI update
      this.emitSyncStatusUpdate(userId, channelId, pageId, finalStatus);

      this.logger.log(
        `[SyncPageHandler] Completed sync for pageId=${pageId}: ${successCount} success, ${failedCount} failed`,
      );
      return { ok: true, pageId, successCount, failedCount };
    } catch (error) {
      // Classify error: infra vs business
      const message: string = error?.message || "Unknown error";
      const statusCode: number | undefined = error?.response?.status;

      const isRedisOrServerIssue =
        message.includes("ECONNREFUSED") ||
        message.includes("ECONNRESET") ||
        message.includes("Redis") ||
        message.includes("Connection is closed") ||
        message.includes("socket") ||
        message.includes("timeout") ||
        statusCode === 500;

      const isStalled = message.includes(
        "job stalled more than allowable limit",
      );

      // Update DB log first so UI is consistent
      await this.syncLogRepo.update(syncLog.id, {
        status: SyncLogStatus.FAILED,
        errorMessage: message,
        errorStack: error.stack,
        httpStatusCode: statusCode,
        completedAt: new Date(),
        message: isStalled
          ? "Job bị treo quá giới hạn cho phép - đã dọn dẹp hàng đợi"
          : isRedisOrServerIssue
            ? "Lỗi hạ tầng, sẽ thử lại 1 lần"
            : "Lỗi nghiệp vụ - bỏ qua và đánh dấu thất bại",
      });

      // Always mark channel sync status as FAILED on catch
      await this.updateSyncStatus(
        userId,
        accountId,
        channelId,
        ChannelSyncStatusEnum.FAILED,
      );

      // Emit failure to UI immediately
      this.emitSyncStatusUpdate(
        userId,
        channelId,
        pageId,
        ChannelSyncStatusEnum.FAILED,
      );

      // Handle stalled: remove from Redis to unblock subsequent jobs
      if (isStalled) {
        try {
          await job.remove();
          this.logger.warn(
            `[SyncPageHandler] Removed stalled job for pageId=${pageId}`,
          );
        } catch (removeErr) {
          this.logger.error(
            `[SyncPageHandler] Failed to remove stalled job: ${removeErr?.message}`,
          );
        }
        // Do not retry stalled by code; BullMQ attempts are set; just stop here
        return;
      }

      // Infra/server: allow exactly one retry (attempts configured in producer = 2)
      if (isRedisOrServerIssue && job.attemptsMade < 1) {
        this.logger.warn(
          `[SyncPageHandler] Infra/server issue for pageId=${pageId}, will allow retry (attempt ${job.attemptsMade + 1})`,
        );
        // Re-throw to trigger BullMQ retry
        throw error;
      }

      // Business error or final attempt exhausted: do not retry further
      this.logger.error(
        `[SyncPageHandler] Business/final failure for pageId=${pageId}: ${message}`,
        error.stack,
      );
      // Ensure job is removed so it doesn't linger in Redis (removeOnFail is true, but double-ensure)
      try {
        await job.remove();
      } catch (removeErr) {
        this.logger.error(
          `[SyncPageHandler] Failed to remove failed job from Redis: ${removeErr?.message}`,
        );
      }
      return;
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
  ) {
    try {
      await this.facebookPagesService.updateSyncStatus(
        userId,
        accountId,
        channelId,
        status,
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
  ) {
    try {
      this.notificationGateway.sendToUser(userId, "facebook:sync-status", {
        channelId,
        pageId,
        syncStatus,
        lastSyncedAt: new Date(),
      });
    } catch (error) {
      this.logger.error(
        `[SyncPageHandler] Failed to emit sync status update: ${error.message}`,
      );
    }
  }

  /**
   * Find resumable sync log for a channel
   * Returns PROCESSING log that was created within last 30 minutes
   */
  private async findResumableSyncLog(
    channelId: number,
  ): Promise<ChannelSyncLogEntity | null> {
    try {
      const logs = await this.syncLogRepo.findByChannelId(channelId, 1);
      if (logs.length === 0) return null;

      const latestLog = logs[0];
      if (latestLog.status !== SyncLogStatus.PROCESSING) return null;

      // Check if log is recent (within 30 minutes)
      const now = new Date();
      const startedAt = new Date(latestLog.startedAt || latestLog.createdAt);
      const duration = now.getTime() - startedAt.getTime();
      const LOCK_DURATION = 30 * 60 * 1000; // 30 minutes

      if (duration > LOCK_DURATION) {
        // Too old, don't resume
        return null;
      }

      return latestLog;
    } catch (error) {
      this.logger.error(
        `[SyncPageHandler] Failed to find resumable log: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Sync conversations from Facebook Page with incremental sync
   * Supports resuming from checkpoint (lastProcessedUrl)
   * Returns sync statistics for logging
   */
  private async syncPageConversations(
    userId: number,
    channelId: number,
    accountId: number,
    pageId: string,
    accessToken: string,
    syncLogId: number,
    resumeFromUrl: string | null = null,
    initialSuccessCount: number = 0,
    initialFailedCount: number = 0,
  ): Promise<{ successCount: number; failedCount: number; errors: any[] }> {
    const fields = "id,snippet,unread_count,updated_time,participants";
    const baseUrl = `${FACEBOOK_GRAPH_API_URL}/${pageId}/conversations`;

    let successCount = initialSuccessCount;
    let failedCount = initialFailedCount;
    const errors: any[] = [];
    let batchCount = 0;
    const UPDATE_INTERVAL = 5; // Update log every 5 batches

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

    // Resume from checkpoint or start fresh
    let nextUrl: string | null;
    if (resumeFromUrl) {
      nextUrl = resumeFromUrl;
      this.logger.log(
        `[SyncPageHandler] Resuming sync from checkpoint URL for pageId=${pageId}, current progress: ${successCount} success, ${failedCount} failed`,
      );
    } else {
      nextUrl = `${baseUrl}?fields=${fields}&limit=50&access_token=${accessToken}`;
      this.logger.log(
        `[SyncPageHandler] Starting ${isInitialSync ? "initial" : "incremental"} sync for pageId=${pageId}` +
          (lastSyncedAt ? `, lastSyncedAt=${lastSyncedAt.toISOString()}` : ""),
      );
    }

    // Paginate through conversations
    while (nextUrl) {
      try {
        const { data } = await this.http.axiosRef.get(nextUrl);
        const conversations = data?.data ?? [];

        if (conversations.length === 0) {
          this.logger.log(
            `[SyncPageHandler] No more conversations to sync for pageId=${pageId}`,
          );
          break;
        }

        // Process all conversations in this batch with error handling
        const batchResult = await this.processAndUpsertConversations(
          conversations,
          pageId,
          channel.id,
          accountId,
          accessToken,
          syncLogId,
          nextUrl,
        );

        successCount += batchResult.successCount;
        failedCount += batchResult.failedCount;
        if (batchResult.errors.length > 0) {
          errors.push(...batchResult.errors);
        }

        batchCount++;

        // Save checkpoint: Update sync log with progress AND last processed URL
        if (batchCount % UPDATE_INTERVAL === 0) {
          await this.syncLogRepo.update(syncLogId, {
            successCount,
            failedCount,
            lastProcessedUrl: data.paging?.next ?? null, // Save checkpoint
            message: `Đang đồng bộ... (${successCount} thành công, ${failedCount} thất bại)`,
          });

          this.logger.log(
            `[SyncPageHandler] Checkpoint saved for pageId=${pageId}: ${successCount} success, ${failedCount} failed`,
          );
        }

        nextUrl = data.paging?.next ?? null;
      } catch (error) {
        // Log API request failure
        this.logger.error(
          `[SyncPageHandler] Failed to fetch conversations batch for pageId=${pageId}: ${error.message}`,
          error.stack,
        );

        // Save error to sync log
        await this.syncLogRepo.create({
          channelId,
          accountId,
          status: SyncLogStatus.FAILED,
          message: `Failed to fetch conversations batch`,
          errorMessage: error.message,
          errorStack: error.stack,
          httpStatusCode: error.response?.status,
          failedUrl: nextUrl || undefined,
          requestPayload: {
            pageId,
            fields: "id,snippet,unread_count,updated_time,participants",
          },
        });

        errors.push({
          url: nextUrl,
          error: error.message,
          statusCode: error.response?.status,
        });

        // If this is a critical API error (auth, rate limit), stop sync
        if (
          error.response?.status === 401 ||
          error.response?.status === 403 ||
          error.response?.status === 429
        ) {
          this.logger.error(
            `[SyncPageHandler] Critical API error (${error.response?.status}), stopping sync`,
          );
          break;
        }

        // For other errors (500, network), try to continue with next page if available
        nextUrl = null; // Stop pagination on error
      }
    }

    this.logger.log(
      `[SyncPageHandler] Sync completed for pageId=${pageId}: ${successCount} success, ${failedCount} failed`,
    );

    return { successCount, failedCount, errors };
  }

  /**
   * Process and upsert conversations into database
   * Maps Facebook conversation data to our schema and batch upserts
   * Returns statistics about success/failed operations
   */
  private async processAndUpsertConversations(
    conversations: any[],
    pageId: string,
    channelId: number,
    accountId: number,
    accessToken: string,
    syncLogId: number,
    currentUrl: string,
  ): Promise<{ successCount: number; failedCount: number; errors: any[] }> {
    const errors: any[] = [];

    // Map Facebook conversation data to our database schema
    const mapped = conversations
      .map((conv: any) => {
        const participants = conv.participants?.data ?? [];
        const userParticipant = participants.find((p: any) => p.id !== pageId);

        // Skip conversations without valid user participant
        if (!userParticipant?.id) {
          errors.push({
            conversationId: conv.id,
            error: "No valid user participant found",
          });
          return null;
        }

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

    if (mapped.length === 0) {
      return { successCount: 0, failedCount: conversations.length, errors };
    }

    try {
      // Batch upsert conversations with automatic retry for deadlocks
      await this.facebookConversationService.upsertMany(mapped);

      this.logger.log(
        `[SyncPageHandler] Upserted ${mapped.length} conversations for pageId=${pageId}`,
      );

      return {
        successCount: mapped.length,
        failedCount: errors.length,
        errors,
      };
    } catch (error) {
      const isDeadlock =
        error.message?.includes("Deadlock") ||
        error.code === "ER_LOCK_DEADLOCK";

      // Log error with appropriate level
      if (isDeadlock) {
        this.logger.error(
          `[SyncPageHandler] Deadlock error after retries for pageId=${pageId}: ${error.message}`,
        );
      } else {
        this.logger.error(
          `[SyncPageHandler] Failed to upsert conversations batch: ${error.message}`,
          error.stack,
        );
      }

      // Save error to sync log
      await this.syncLogRepo.create({
        channelId,
        accountId,
        status: SyncLogStatus.FAILED,
        message: isDeadlock
          ? `Database deadlock after retries`
          : `Failed to upsert conversations batch`,
        errorMessage: error.message,
        errorStack: error.stack,
        httpStatusCode: isDeadlock ? 409 : undefined, // 409 Conflict for deadlock
        failedUrl: currentUrl,
        requestPayload: {
          conversationIds: mapped.map((c) => c.conversationId),
          batchSize: mapped.length,
        },
      });

      return {
        successCount: 0,
        failedCount: mapped.length,
        errors: [
          {
            batch: mapped.map((c) => c.conversationId),
            error: error.message,
            isDeadlock,
          },
        ],
      };
    }
  }
}
