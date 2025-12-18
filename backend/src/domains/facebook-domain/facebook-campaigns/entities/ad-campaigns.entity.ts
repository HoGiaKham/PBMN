import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/application/shared/types/channel-provider.type";
import { Entity, Column, Index, Unique, ManyToOne, JoinColumn } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Index("idx_ad_campaign_ad_channel_id", ["adChannelId"])
@Index("idx_ad_campaign_provider", ["provider"])
@Index("idx_ad_campaign_provider_id", ["providerId"])
@Entity({ name: "ad_campaign" })
@Unique("UQ_campaign_provider_pid_channel", [
  "provider",
  "providerId",
  "adChannelId",
])
export class AdCampaign extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "ad_channel_id" })
  adChannelId: string;

  @ManyToOne(() => AdChannel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ad_channel_id" })
  adChannel: AdChannel;

  @Column({ type: "enum", enum: ChannelProviderEnum, name: "provider" })
  provider: ChannelProviderEnum;

  @Column({ type: "varchar", length: 64, name: "provider_id" })
  providerId: string;

  @Column({ type: "varchar", length: 512, nullable: true, name: "name" })
  name?: string;

  @Column({ type: "varchar", length: 64, nullable: true, name: "status" })
  status?: string;

  @Column({ type: "varchar", length: 64, nullable: true, name: "objective" })
  objective?: string;

  @Column({ type: "simple-json", nullable: true, name: "raw" })
  raw?: Record<string, any> | null;
}
