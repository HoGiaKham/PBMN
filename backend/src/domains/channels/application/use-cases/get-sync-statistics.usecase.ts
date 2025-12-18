import { Inject, Injectable } from "@nestjs/common";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { IChannelSyncLogRepository } from "../../domain/repositories/channel-sync-log.repository.interface";
import { SyncLogStatus } from "../../domain/entities/channel-sync-log.entity";

/**
 * Use case: Lấy thống kê từ sync logs
 */
@Injectable()
export class GetSyncStatisticsUseCase {
  constructor(
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  async execute(channelId: string): Promise<{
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
}

