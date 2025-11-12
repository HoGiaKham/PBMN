import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  ManyToOne,
  JoinColumn,
} from "typeorm";

@Entity({ name: "ad_campaign" })
@Unique("UQ_campaign_provider_pid_channel", [
  "provider",
  "providerId",
  "adChannelId",
])
export class AdCampaign {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: "int" })
  @Index()
  adChannelId: number;

  @ManyToOne(() => AdChannel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "adChannelId" })
  adChannel: AdChannel;

  @Column({ type: "enum", enum: ChannelProviderEnum })
  @Index()
  provider: ChannelProviderEnum;

  @Column({ type: "varchar", length: 64 })
  @Index()
  providerId: string;

  @Column({ type: "varchar", length: 512, nullable: true })
  name?: string;

  @Column({ type: "varchar", length: 64, nullable: true })
  status?: string;

  @Column({ type: "varchar", length: 64, nullable: true })
  objective?: string;

  @Column({ type: "simple-json", nullable: true })
  raw?: Record<string, any> | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
