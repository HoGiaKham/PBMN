import { Inject, Injectable } from "@nestjs/common";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { IChannelSyncLogRepository } from "../../domain/repositories/channel-sync-log.repository.interface";
import { ChannelSyncLogEntity } from "../../domain/entities/channel-sync-log.entity";

/**
 * Use case: Lấy danh sách sync logs cho một channel
 */
@Injectable()
export class GetSyncLogsByChannelIdUseCase {
  constructor(
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  async execute(
    channelId: string,
    limit = 10,
  ): Promise<ChannelSyncLogEntity[]> {
    return this.syncLogRepo.findByChannelId(channelId, limit);
  }
}

