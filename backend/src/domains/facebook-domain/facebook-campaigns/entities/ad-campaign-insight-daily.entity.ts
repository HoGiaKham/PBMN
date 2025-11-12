import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  Unique,
  ManyToOne,
  JoinColumn,
} from "typeorm";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Index("idx_ad_campaign_insight_daily_ad_channel_id", ["adChannelId"])
@Index("idx_ad_campaign_insight_daily_provider", ["provider"])
@Index("idx_ad_campaign_insight_daily_campaign_provider_id", ["campaignProviderId"])
@Index("idx_ad_campaign_insight_daily_date", ["date"])
@Entity({ name: "ad_campaign_insight_daily" })
@Unique("UQ_insight_provider_channel_campaign_date", [
  "provider",
  "adChannelId",
  "campaignProviderId",
  "date",
])
export class AdCampaignInsightDaily extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "ad_channel_id" })
  adChannelId: number;

  @ManyToOne(() => AdChannel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "ad_channel_id" })
  adChannel: AdChannel;

  @Column({ type: "enum", enum: ChannelProviderEnum, name: "provider" })
  provider: ChannelProviderEnum;

  @Column({ type: "varchar", length: 64, name: "campaign_provider_id" })
  campaignProviderId: string; // campaign_id bên Facebook

  @Column({ type: "date", name: "date" })
  date: string; // YYYY-MM-DD (theo timezone của ad account)

  // ---- Metrics cơ bản (Facebook thường trả string -> parse number khi lưu) ----
  @Column({ type: "int", default: 0, name: "impressions" })
  impressions: number;

  @Column({ type: "int", default: 0, name: "reach" })
  reach: number;

  @Column({ type: "int", default: 0, name: "clicks" })
  clicks: number;

  @Column({ type: "int", default: 0, name: "inline_link_clicks" })
  inlineLinkClicks: number;

  @Column({
    type: "decimal",
    precision: 18,
    scale: 4,
    default: 0,
    name: "spend",
  })
  spend: string; // dùng string để tránh mất precision (TypeORM khuyến nghị)

  @Column({
    type: "decimal",
    precision: 12,
    scale: 4,
    nullable: true,
    name: "cpc",
  })
  cpc: string | null;

  @Column({
    type: "decimal",
    precision: 12,
    scale: 4,
    nullable: true,
    name: "cpm",
  })
  cpm: string | null;

  @Column({
    type: "decimal",
    precision: 6,
    scale: 4,
    nullable: true,
    name: "ctr",
  })
  ctr: string | null;

  // ---- Các mảng động: để simple-json cho tương thích MySQL/Postgres ----
  @Column({ type: "simple-json", nullable: true, name: "actions" })
  actions?: Record<string, any>[] | null;

  @Column({ type: "simple-json", nullable: true, name: "action_values" })
  actionValues?: Record<string, any>[] | null;

  @Column({ type: "simple-json", nullable: true, name: "purchase_roas" })
  purchaseRoas?: Record<string, any>[] | null;

  // (tuỳ chọn) raw để debug nhanh
  @Column({ type: "simple-json", nullable: true, name: "raw" })
  raw?: Record<string, any> | null;
}
