import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { GetSyncLogsDto } from "../../application/dto/get-sync-logs.dto";
import { SyncLogStatus } from "../../domain/entities/channel-sync-log.entity";
import { GetSyncLogsByChannelIdUseCase } from "../../application/use-cases/get-sync-logs-by-channel-id.usecase";
import { GetSyncLogsByAccountIdUseCase } from "../../application/use-cases/get-sync-logs-by-account-id.usecase";

@Controller("channel-sync-logs")
@UseGuards(JwtAuthGuard)
export class ChannelSyncLogController {
  constructor(
    private readonly getSyncLogsByChannelIdUseCase: GetSyncLogsByChannelIdUseCase,
    private readonly getSyncLogsByAccountIdUseCase: GetSyncLogsByAccountIdUseCase,
  ) {}

  /**
   * Get sync logs by account ID or channel ID
   */
  @Get()
  async getSyncLogs(
    @CurrentUserId() userId: string,
    @Query() dto: GetSyncLogsDto,
  ) {
    const limit = dto.limit ?? 50;
    const prioritizeProcessing = <T extends { status: SyncLogStatus }>(
      logs: T[],
    ): T[] => {
      const getPriority = (status: SyncLogStatus) => {
        if (status === SyncLogStatus.PROCESSING) return 0;
        if (status === SyncLogStatus.QUEUED) return 1;
        return 2;
      };

      return [...logs].sort(
        (a, b) => getPriority(a.status) - getPriority(b.status),
      );
    };

    if (dto.accountId) {
      const logs = await this.getSyncLogsByAccountIdUseCase.execute(
        dto.accountId,
        limit,
      );
      const sorted = prioritizeProcessing(logs);
      return {
        success: true,
        data: sorted,
        total: sorted.length,
      };
    }

    if (dto.channelId) {
      const logs = await this.getSyncLogsByChannelIdUseCase.execute(
        dto.channelId,
        limit,
      );
      const sorted = prioritizeProcessing(logs);
      return {
        success: true,
        data: sorted,
        total: sorted.length,
      };
    }

    return {
      success: false,
      message: "accountId or channelId is required",
    };
  }

  /**
   * Get sync statistics for an account
   */
  @Get("statistics")
  async getStatistics(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId: string,
  ) {
    if (!accountId) {
      return {
        success: false,
        message: "accountId is required",
      };
    }

    // Get all logs for account
    const logs = await this.getSyncLogsByAccountIdUseCase.execute(
      accountId,
      100,
    );

    // Calculate statistics
    const stats = {
      totalSyncs: logs.length,
      successfulSyncs: logs.filter((l) => l.status === SyncLogStatus.SUCCESS)
        .length,
      failedSyncs: logs.filter((l) => l.status === SyncLogStatus.FAILED).length,
      partialSyncs: logs.filter((l) => l.status === SyncLogStatus.PARTIAL)
        .length,
      queuedSyncs: logs.filter((l) => l.status === SyncLogStatus.QUEUED).length,
      processingSyncs: logs.filter((l) => l.status === SyncLogStatus.PROCESSING)
        .length,
      totalConversationsSynced: logs.reduce(
        (sum, l) => sum + (l.successCount || 0),
        0,
      ),
      totalConversationsFailed: logs.reduce(
        (sum, l) => sum + (l.failedCount || 0),
        0,
      ),
      lastSyncAt: logs[0]?.createdAt,
      recentErrors: logs
        .filter(
          (l) =>
            l.status !== SyncLogStatus.SUCCESS &&
            l.status !== SyncLogStatus.PROCESSING &&
            l.status !== SyncLogStatus.QUEUED,
        )
        .slice(0, 10)
        .map((l) => ({
          channelId: l.channelId,
          channelName: l.channel?.providerName,
          errorMessage: l.errorMessage,
          httpStatusCode: l.httpStatusCode,
          createdAt: l.createdAt,
        })),
    };

    return {
      success: true,
      data: stats,
    };
  }

  /**
   * Get retryable URLs from failed logs
   */
  @Get("retryable")
  async getRetryableUrls(
    @CurrentUserId() userId: string,
    @Query("accountId") accountId: string,
  ) {
    if (!accountId) {
      return {
        success: false,
        message: "accountId is required",
      };
    }

    const logs = await this.getSyncLogsByAccountIdUseCase.execute(
      accountId,
      50,
    );

    const retryable = logs
      .filter(
        (log) =>
          log.failedUrl &&
          (log.status === SyncLogStatus.FAILED ||
            log.status === SyncLogStatus.PARTIAL),
      )
      .map((log) => ({
        logId: log.id,
        channelId: log.channelId,
        channelName: log.channel?.providerName,
        failedUrl: log.failedUrl,
        errorMessage: log.errorMessage,
        httpStatusCode: log.httpStatusCode,
        createdAt: log.createdAt,
      }));

    return {
      success: true,
      data: retryable,
      total: retryable.length,
    };
  }
}
