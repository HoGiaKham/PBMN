import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from "typeorm";
import {
  AdChannelProvider,
  AdChannelProviderEnum,
} from "../types/ad-channel-provider.type";
import { AdChannelStatus } from "../types/ad-channel-status.type";
import { ChannelWebhookStatusEnum } from "../types/channel-webhook-status.enum";
import { AccountAdChannel } from "./account-ad-channel.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("ad_channel")
@Unique(["adProviderId"])
export class AdChannel extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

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
