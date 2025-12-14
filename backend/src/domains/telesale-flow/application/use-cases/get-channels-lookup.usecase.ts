import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Channel } from "../../../channels/domain/entities/channel.entity";
import { AccountChannel } from "../../../channels/domain/entities/account-channel.entity";
import { TelesalesFlowAssignmentChannelEntity } from "../../domain/entities/telesales-flow-assignment-channel.entity";
import { TelesalesFlowAssignmentEntity } from "../../domain/entities/telesales-flow-assignment.entity";
import { ChannelLookupResponseDto } from "../dto/channel-lookup-response.dto";
import { AccountChannelRole } from "../../../channels/types/enums/account-channel-role.enum";

@Injectable()
export class GetChannelsLookupUseCase {
  constructor(
    @InjectRepository(Channel)
    private readonly channelRepository: Repository<Channel>,
    @InjectRepository(AccountChannel)
    private readonly accountChannelRepository: Repository<AccountChannel>,
    @InjectRepository(TelesalesFlowAssignmentChannelEntity)
    private readonly flowChannelRepository: Repository<TelesalesFlowAssignmentChannelEntity>,
  ) {}

  async execute(): Promise<ChannelLookupResponseDto[]> {
    // Query tất cả channels với flow và connector info
    const queryResult = await this.channelRepository
      .createQueryBuilder("channel")
      .leftJoin(
        TelesalesFlowAssignmentChannelEntity,
        "flowChannel",
        "flowChannel.channelId = channel.id",
      )
      .leftJoin(
        TelesalesFlowAssignmentEntity,
        "flow",
        "flow.id = flowChannel.flowId AND flow.isActive = :isActive",
        { isActive: true },
      )
      .leftJoin(
        AccountChannel,
        "accountChannel",
        "accountChannel.channelId = channel.id AND accountChannel.isActive = :accountChannelActive",
        { accountChannelActive: true },
      )
      .leftJoin("accountChannel.user", "user")
      .leftJoin("accountChannel.account", "account")
      .select([
        "channel.id",
        "channel.providerId",
        "channel.providerName",
        "channel.provider",
        "channel.providerCategory",
        "channel.webhookStatus",
        "channel.syncStatus",
        "channel.lastSyncedAt",
        "channel.createdAt",
        "channel.updatedAt",
        "flow.id",
        "flow.name",
        "user.id",
        "user.fullName",
        "user.username",
      ])
      .orderBy("channel.providerName", "ASC")
      .getRawMany();

    // Query riêng để lấy owner info từ accountChannel có role AD_OWNER
    const ownerQueryResult = await this.accountChannelRepository
      .createQueryBuilder("ac")
      .leftJoinAndSelect("ac.user", "user")
      .where("ac.isActive = :isActive", { isActive: true })
      .andWhere("ac.roles::jsonb @> :roleArray::jsonb", {
        roleArray: JSON.stringify([AccountChannelRole.AD_OWNER]),
      })
      .getMany();

    // Tạo map channelId -> owner user
    const ownerMap = new Map<string, { id: string; fullName: string; username: string }>();
    for (const ac of ownerQueryResult) {
      if (ac.user && !ownerMap.has(ac.channelId)) {
        ownerMap.set(ac.channelId, {
          id: ac.user.id,
          fullName: ac.user.fullName,
          username: ac.user.username,
        });
      }
    }

    // Group by channel id để xử lý trường hợp một channel có nhiều account channels
    const channelMap = new Map<string, ChannelLookupResponseDto>();

    for (const row of queryResult) {
      const channelId = row.channel_id;

      if (!channelMap.has(channelId)) {
        const owner = ownerMap.get(channelId);
        channelMap.set(channelId, {
          id: row.channel_id,
          providerId: row.channel_provider_id,
          providerName: row.channel_provider_name,
          provider: row.channel_provider,
          providerCategory: row.channel_provider_category,
          webhookStatus: row.channel_webhook_status,
          syncStatus: row.channel_sync_status,
          lastSyncedAt: row.channel_last_synced_at,
          createdAt: row.channel_created_at,
          updatedAt: row.channel_updated_at,
          flowId: row.flow_id,
          flowName: row.flow_name,
          connectorId: row.user_id,
          connectorName: row.user_full_name,
          connectorUsername: row.user_username,
          ownerId: owner?.id,
          ownerName: owner?.fullName,
          ownerUsername: owner?.username,
          isAvailable: !row.flow_id, // Available nếu chưa có flow
        });
      } else {
        // Nếu đã có channel, update connector nếu chưa có
        const existing = channelMap.get(channelId)!;
        if (!existing.connectorId && row.user_id) {
          existing.connectorId = row.user_id;
          existing.connectorName = row.user_full_name;
          existing.connectorUsername = row.user_username;
        }
        // Update owner nếu chưa có
        if (!existing.ownerId) {
          const owner = ownerMap.get(channelId);
          if (owner) {
            existing.ownerId = owner.id;
            existing.ownerName = owner.fullName;
            existing.ownerUsername = owner.username;
          }
        }
      }
    }

    return Array.from(channelMap.values());
  }
}

