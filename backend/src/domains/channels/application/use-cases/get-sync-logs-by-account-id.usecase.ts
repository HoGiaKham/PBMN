import { Inject, Injectable } from "@nestjs/common";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { IChannelSyncLogRepository } from "../../domain/repositories/channel-sync-log.repository.interface";
import { ChannelSyncLogEntity } from "../../domain/entities/channel-sync-log.entity";

/**
 * Use case: Lấy danh sách sync logs cho một account
 */
@Injectable()
export class GetSyncLogsByAccountIdUseCase {
  constructor(
    @Inject(ChannelSyncLogRepositoryToken)
    private readonly syncLogRepo: IChannelSyncLogRepository,
  ) {}

  async execute(
    accountId: string,
    limit = 50,
  ): Promise<ChannelSyncLogEntity[]> {
    return this.syncLogRepo.findByAccountId(accountId, limit);
  }
}

