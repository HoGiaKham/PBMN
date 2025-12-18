import { Inject, Injectable } from "@nestjs/common";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { IChannelSyncLogRepository } from "../../domain/repositories/channel-sync-log.repository.interface";
import { SyncLogStatus } from "../../domain/entities/channel-sync-log.entity";

/**
 * Use case: Lấy danh sách URLs cần retry từ failed logs
 */
@Injectable()
export class GetRetryableUrlsUseCase {
  constructor(
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  async execute(channelId: string): Promise<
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
}

