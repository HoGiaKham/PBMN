import { ChannelSyncLogEntity } from "../entities/channel-sync-log.entity";

export { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";

export interface IChannelSyncLogRepository {
  /**
   * Create a new sync log
   */
  create(data: Partial<ChannelSyncLogEntity>): Promise<ChannelSyncLogEntity>;

  /**
   * Update a sync log
   */
  update(
    id: string,
    data: Partial<ChannelSyncLogEntity>,
  ): Promise<ChannelSyncLogEntity>;

  /**
   * Find log by id
   */
  findById(id: string): Promise<ChannelSyncLogEntity | null>;

  /**
   * Find logs by channel ID
   */
  findByChannelId(
    channelId: string,
    limit?: number,
  ): Promise<ChannelSyncLogEntity[]>;

  /**
   * Find logs by account ID
   */
  findByAccountId(
    accountId: string,
    limit?: number,
  ): Promise<ChannelSyncLogEntity[]>;

  /**
   * Get latest sync log for a channel
   */
  getLatestByChannelId(channelId: string): Promise<ChannelSyncLogEntity | null>;

  /**
   * Find logs by status (for cleanup purposes)
   */
  findByStatus(status: string): Promise<ChannelSyncLogEntity[]>;
}
