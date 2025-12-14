import { Column, Entity, OneToMany, Unique } from "typeorm";
import {
  AdChannelProvider,
  AdChannelProviderEnum,
} from "../../types/ad-channel-provider.type";
import { AdChannelStatus } from "../../types/ad-channel-status.type";
import { ChannelWebhookStatusEnum } from "../../types/channel-webhook-status.enum";
import { AccountAdChannel } from "./account-ad-channel.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("ad_channel")
@Unique("UQ_ad_channel_provider_id", ["adProviderId"])
export class AdChannel extends BaseSnowflakeEntity {
  @Column({ type: "enum", enum: AdChannelProviderEnum, name: "provider" })
  provider: AdChannelProvider;

  @Column({ length: 128, name: "ad_provider_id", nullable: false })
  adProviderId: string;

  @Column({ length: 255, name: "ad_provider_name" })
  adProviderName: string;

  @Column({
    type: "enum",
    enum: AdChannelStatus,
    default: AdChannelStatus.ACTIVE,
    name: "status",
  })
  status: AdChannelStatus;

  @Column({
    type: "enum",
    enum: ChannelWebhookStatusEnum,
    default: ChannelWebhookStatusEnum.INACTIVE,
    name: "webhook_status",
  })
  webhookStatus: ChannelWebhookStatusEnum;

  @OneToMany(() => AccountAdChannel, (ac) => ac.adChannel)
  accountAdChannels: AccountAdChannel[];
}
