import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Column, Entity, OneToMany, Unique } from "typeorm";
import {
  ChannelProvider,
  ChannelProviderEnum,
} from "../../types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "../../types/channel-webhook-status.enum";
import { ChannelSyncStatusEnum } from "../../types/enums/channel-sync-status.enum";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("channel")
@Unique("UQ_channel_provider_id", ["providerId"])
export class Channel extends BaseSnowflakeEntity {
  @Column({ name: "provider_id" })
  providerId: string;

  @Column({ name: "provider_name" })
  providerName: string;

  @Column({ nullable: true, name: "provider_category" })
  providerCategory?: string;

  @Column({ type: "enum", enum: ChannelProviderEnum, name: "provider" })
  provider: ChannelProvider;

  @Column({
    type: "enum",
    enum: ChannelWebhookStatusEnum,
    default: ChannelWebhookStatusEnum.INACTIVE,
    name: "webhook_status",
  })
  webhookStatus: ChannelWebhookStatusEnum;

  @Column({
    type: "varchar",
    length: 50,
    default: ChannelSyncStatusEnum.NEVER_SYNCED,
    name: "sync_status",
  })
  syncStatus: ChannelSyncStatusEnum;

  @Column({ type: "timestamptz", nullable: true, name: "last_synced_at" })
  lastSyncedAt?: Date;

  @OneToMany(() => AccountChannel, (ac) => ac.channel)
  accountChannels: AccountChannel[];
}
