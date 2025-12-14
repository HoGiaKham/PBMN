import { Inject, Injectable, Logger } from "@nestjs/common";
import { IChannelSyncLogRepository } from "./domain/repositories/channel-sync-log.repository.interface";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import {
  ChannelSyncLogEntity,
  SyncLogStatus,
} from "./domain/entities/channel-sync-log.entity";

/**
 * Service để quản lý sync logs
 * Cung cấp methods để query logs và phân tích errors
 */
@Injectable()
export class ChannelSyncLogService {
  private readonly logger = new Logger(ChannelSyncLogService.name);

  constructor(
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  /**
   * Lấy danh sách sync logs cho một channel
   */
  async getLogsByChannelId(
    channelId: string,
    limit = 10,
  ): Promise<ChannelSyncLogEntity[]> {
    return this.syncLogRepo.findByChannelId(channelId, limit);
  }

  /**
   * Lấy danh sách sync logs cho một account
   */
  async getLogsByAccountId(
    accountId: string,
    limit = 50,
  ): Promise<ChannelSyncLogEntity[]> {
    return this.syncLogRepo.findByAccountId(accountId, limit);
  }

  /**
   * Lấy log mới nhất của channel
   */
  async getLatestLog(channelId: string): Promise<ChannelSyncLogEntity | null> {
    return this.syncLogRepo.getLatestByChannelId(channelId);
  }

  /**
   * Lấy thống kê từ sync logs
   */
  async getSyncStatistics(channelId: string): Promise<{
    totalSyncs: number;
    successfulSyncs: number;
    failedSyncs: number;
    partialSyncs: number;
    queuedSyncs: number;
    processingSyncs: number;
    totalConversationsSynced: number;
    totalConversationsFailed: number;
    lastSyncAt?: Date;
    lastSuccessAt?: Date;
  }> {
    const logs = await this.syncLogRepo.findByChannelId(channelId, 100);

    return {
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
      lastSuccessAt: logs.find((l) => l.status === SyncLogStatus.SUCCESS)
        ?.createdAt,
    };
  }

  /**
   * Lấy danh sách URLs cần retry từ failed logs
   */
  async getRetryableUrls(channelId: string): Promise<
    {
      logId: string;
      failedUrl: string;
      errorMessage?: string;
      httpStatusCode?: number;
      createdAt: Date;
    }[]
  > {
    const logs = await this.syncLogRepo.findByChannelId(channelId, 50);

    return logs
      .filter(
        (log) =>
          log.failedUrl &&
          (log.status === SyncLogStatus.FAILED ||
            log.status === SyncLogStatus.PARTIAL),
      )
      .map((log) => ({
        logId: log.id,
        failedUrl: log.failedUrl!,
        errorMessage: log.errorMessage,
        httpStatusCode: log.httpStatusCode,
        createdAt: log.createdAt,
      }));
  }

  /**
   * Phân tích lỗi thường gặp
   */
  async analyzeErrors(channelId: string): Promise<
    {
      errorType: string;
      count: number;
      statusCodes: number[];
    }[]
  > {
    const logs = await this.syncLogRepo.findByChannelId(channelId, 100);
    const errorMap = new Map<
      string,
      { count: number; statusCodes: Set<number> }
    >();

    logs
      .filter((log) => log.status !== SyncLogStatus.SUCCESS)
      .forEach((log) => {
        const errorType = this.categorizeError(
          log.errorMessage,
          log.httpStatusCode,
        );
        const existing = errorMap.get(errorType) || {
          count: 0,
          statusCodes: new Set(),
        };
        existing.count++;
        if (log.httpStatusCode) {
          existing.statusCodes.add(log.httpStatusCode);
        }
        errorMap.set(errorType, existing);
      });

    return Array.from(errorMap.entries()).map(([errorType, data]) => ({
      errorType,
      count: data.count,
      statusCodes: Array.from(data.statusCodes),
    }));
  }

  /**
   * Helper method để phân loại lỗi
   */
  private categorizeError(errorMessage?: string, statusCode?: number): string {
    if (!errorMessage) return "Unknown Error";

    if (statusCode === 401 || statusCode === 403) return "Authentication Error";
    if (statusCode === 429) return "Rate Limit";
    if (statusCode && statusCode >= 500) return "Server Error";
    if (errorMessage.includes("timeout")) return "Timeout Error";
    if (errorMessage.includes("network")) return "Network Error";
    if (errorMessage.includes("No valid user participant"))
      return "Data Validation Error";

    return "Other Error";
  }
}
