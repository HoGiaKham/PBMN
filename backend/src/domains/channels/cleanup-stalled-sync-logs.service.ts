import { Inject, Injectable, Logger, OnModuleInit } from "@nestjs/common";
import {
  ChannelSyncLogRepositoryToken,
  IChannelSyncLogRepository,
} from "src/domains/channels/repositories/channel-sync-log.repository.interface";
import { SyncLogStatus } from "src/domains/channels/entities/channel-sync-log.entity";

/**
 * Service to cleanup stalled sync logs when server restarts
 * Marks PROCESSING logs as FAILED if they were interrupted
 */
@Injectable()
export class CleanupStalledSyncLogsService implements OnModuleInit {
  private readonly logger = new Logger(CleanupStalledSyncLogsService.name);

  constructor(
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  async onModuleInit() {
    // await this.cleanupStalledLogs();
  }

  /**
   * Find and mark all PROCESSING logs as FAILED
   * Only mark logs that are older than lockDuration (30 minutes)
   * This prevents marking logs that are still being processed
   *
   * NOTE: We DON'T mark as FAILED immediately anymore
   * Instead, we keep PROCESSING logs so they can be resumed by retry jobs
   */
  async cleanupStalledLogs(): Promise<void> {
    try {
      this.logger.log(
        "[CleanupStalledSyncLogs] Checking for stalled sync logs...",
      );

      // Get all PROCESSING logs
      const processingLogs = await this.syncLogRepo.findByStatus(
        SyncLogStatus.PROCESSING,
      );

      if (processingLogs.length === 0) {
        this.logger.log("[CleanupStalledSyncLogs] No processing logs found");
        return;
      }

      const LOCK_DURATION = 30 * 60 * 1000; // 30 minutes
      const now = new Date();

      // Filter logs that are older than LOCK_DURATION
      const stalledLogs = processingLogs.filter((log) => {
        const startedAt = new Date(log.startedAt || log.createdAt);
        const duration = now.getTime() - startedAt.getTime();
        return duration > LOCK_DURATION;
      });

      if (stalledLogs.length === 0) {
        this.logger.log(
          `[CleanupStalledSyncLogs] Found ${processingLogs.length} processing logs, but none are stalled (< 30 min old)`,
        );
        return;
      }

      // Just log for monitoring - don't mark as FAILED yet
      // BullMQ will retry the job and it will resume from checkpoint
      this.logger.warn(
        `[CleanupStalledSyncLogs] Found ${stalledLogs.length} stalled logs (out of ${processingLogs.length} processing)`,
      );

      for (const log of stalledLogs) {
        const startedAt = new Date(log.startedAt || log.createdAt);
        const duration = Math.floor(
          (now.getTime() - startedAt.getTime()) / 1000 / 60,
        ); // minutes

        this.logger.log(
          `[CleanupStalledSyncLogs] Stalled log found: ${log.id} (channel ${log.channelId}) - stalled for ${duration} minutes, progress: ${log.successCount || 0} success, has checkpoint: ${!!log.lastProcessedUrl}`,
        );
      }

      this.logger.log(
        "[CleanupStalledSyncLogs] Cleanup completed (logs kept for retry)",
      );
    } catch (error) {
      this.logger.error(
        `[CleanupStalledSyncLogs] Failed to cleanup stalled logs: ${error.message}`,
        error.stack,
      );
    }
  }
}
