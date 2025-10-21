import { AccountChannel } from "src/domains/channels/entities/account-channel.entity";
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
  ChannelProvider,
  ChannelProviderEnum,
} from "../types/channel-provider.type";
import { ChannelWebhookStatusEnum } from "../types/channel-webhook-status.enum";
import { ChannelSyncStatusEnum } from "../types/enums/channel-sync-status.enum";

@Entity("channel")
@Unique(["providerId"])
export class Channel {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  accountId: number;

  @Column()
  providerId: string;

  @Column()
  providerName: string;

  @Column({ nullable: true })
  providerCategory?: string;

  @Column({ type: "enum", enum: ChannelProviderEnum })
  provider: ChannelProvider;

  @Column({
    type: "enum",
    enum: ChannelWebhookStatusEnum,
    default: ChannelWebhookStatusEnum.INACTIVE,
  })
  webhookStatus: ChannelWebhookStatusEnum;

  @Column({
    type: "varchar",
    length: 50,
    default: ChannelSyncStatusEnum.PENDING,
  })
  syncStatus: ChannelSyncStatusEnum;

  @Column({ type: "text", nullable: true })
  syncMessage?: string;

  @Column({ nullable: true })
  lastSyncedAt?: Date;

  @OneToMany(() => AccountChannel, (ac) => ac.channel)
  accountChannels: AccountChannel[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
