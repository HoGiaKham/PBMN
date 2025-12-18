import { Inject, Injectable } from "@nestjs/common";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { IChannelSyncLogRepository } from "../../domain/repositories/channel-sync-log.repository.interface";
import { ChannelSyncLogEntity } from "../../domain/entities/channel-sync-log.entity";

/**
 * Use case: Lấy log mới nhất của channel
 */
@Injectable()
export class GetLatestSyncLogUseCase {
  constructor(
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  async execute(channelId: string): Promise<ChannelSyncLogEntity | null> {
    return this.syncLogRepo.getLatestByChannelId(channelId);
  }
}

