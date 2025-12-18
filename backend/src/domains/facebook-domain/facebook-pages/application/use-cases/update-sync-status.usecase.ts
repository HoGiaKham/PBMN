import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelSyncStatusEnum } from "src/domains/channels/application/shared/types/enums/channel-sync-status.enum";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { Repository } from "typeorm";

@Injectable()
export class UpdateSyncStatusUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepo: Repository<Channel>,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  /**
   * Update sync status for channel
   *
   * @param params - Parameters for updating sync status
   */
  async execute({
    channelId,
    status,
    userId,
    pageId,
    notify = false,
    updateLastSyncedAt = true,
    lastSyncedAt,
  }: {
    channelId: string;
    status: ChannelSyncStatusEnum;
    userId?: string;
    pageId?: string;
    notify?: boolean;
    updateLastSyncedAt?: boolean;
    lastSyncedAt?: Date;
  }): Promise<void> {
    const updatePayload: Partial<Channel> = {
      syncStatus: status,
    };

    if (updateLastSyncedAt) {
      updatePayload.lastSyncedAt = lastSyncedAt ?? new Date();
    }

    await this.channelRepo.update({ id: channelId }, updatePayload);

    if (notify && userId && pageId) {
      this.notificationGateway.sendToUser(userId, "facebook:sync-status", {
        channelId,
        pageId,
        syncStatus: status,
        ...(updateLastSyncedAt && {
          lastSyncedAt: updatePayload.lastSyncedAt,
        }),
      });
    }
  }
}

