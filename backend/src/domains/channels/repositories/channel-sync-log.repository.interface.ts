import { ChannelSyncLogEntity } from "../entities/channel-sync-log.entity";

export const ChannelSyncLogRepositoryToken = Symbol("ChannelSyncLogRepository");

export interface IChannelSyncLogRepository {
  /**
   * Create a new sync log
   */
  create(data: Partial<ChannelSyncLogEntity>): Promise<ChannelSyncLogEntity>;

  /**
   * Update a sync log
   */
  update(
    id: number,
    data: Partial<ChannelSyncLogEntity>,
  ): Promise<ChannelSyncLogEntity>;

  /**
   * Find log by id
   */
  findById(id: number): Promise<ChannelSyncLogEntity | null>;

  /**
   * Find logs by channel ID
   */
  findByChannelId(
    channelId: number,
    limit?: number,
  ): Promise<ChannelSyncLogEntity[]>;

  /**
   * Find logs by account ID
   */
  findByAccountId(
    accountId: number,
    limit?: number,
  ): Promise<ChannelSyncLogEntity[]>;

  /**
   * Get latest sync log for a channel
   */
  getLatestByChannelId(channelId: number): Promise<ChannelSyncLogEntity | null>;

  /**
   * Find logs by status (for cleanup purposes)
   */
  findByStatus(status: string): Promise<ChannelSyncLogEntity[]>;
}
