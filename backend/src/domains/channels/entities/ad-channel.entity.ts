import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import {
  AdChannelProvider,
  AdChannelProviderEnum,
} from "../types/ad-channel-provider.type";
import { AdChannelStatus } from "../types/ad-channel-status.type";
import { ChannelWebhookStatusEnum } from "../types/channel-webhook-status.enum";
import { AccountAdChannel } from "./account-ad-channel.entity";

@Entity("ad_channel")
@Unique(["adProviderId"])
export class AdChannel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "enum", enum: AdChannelProviderEnum })
  provider: AdChannelProvider;

  @Column({ length: 128 })
  adProviderId: string;

  @Column({ length: 255 })
  adProviderName: string;

  @Column({
    type: "enum",
    enum: AdChannelStatus,
    default: AdChannelStatus.ACTIVE,
  })
  status: AdChannelStatus;

  @Column({
    type: "enum",
    enum: ChannelWebhookStatusEnum,
    default: ChannelWebhookStatusEnum.INACTIVE,
  })
  webhookStatus: ChannelWebhookStatusEnum;

  @OneToMany(() => AccountAdChannel, (ac) => ac.adChannel)
  accountAdChannels: AccountAdChannel[];

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
