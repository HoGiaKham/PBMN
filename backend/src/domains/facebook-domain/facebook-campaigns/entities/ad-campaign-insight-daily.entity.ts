import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { ChannelProviderEnum } from "src/domains/channels/types/channel-provider.type";
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  Unique,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from "typeorm";

@Entity({ name: "ad_campaign_insight_daily" })
@Unique("UQ_insight_provider_channel_campaign_date", [
  "provider",
  "adChannelId",
  "campaignProviderId",
  "date",
])
export class AdCampaignInsightDaily {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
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
  campaignProviderId: string; // campaign_id bên Facebook

  @Column({ type: "date" })
  @Index()
  date: string; // YYYY-MM-DD (theo timezone của ad account)

  // ---- Metrics cơ bản (Facebook thường trả string -> parse number khi lưu) ----
  @Column({ type: "int", default: 0 })
  impressions: number;

  @Column({ type: "int", default: 0 })
  reach: number;

  @Column({ type: "int", default: 0 })
  clicks: number;

  @Column({ type: "int", default: 0 })
  inlineLinkClicks: number;

  @Column({ type: "decimal", precision: 18, scale: 4, default: 0 })
  spend: string; // dùng string để tránh mất precision (TypeORM khuyến nghị)

  @Column({ type: "decimal", precision: 12, scale: 4, nullable: true })
  cpc: string | null;

  @Column({ type: "decimal", precision: 12, scale: 4, nullable: true })
  cpm: string | null;

  @Column({ type: "decimal", precision: 6, scale: 4, nullable: true })
  ctr: string | null;

  // ---- Các mảng động: để simple-json cho tương thích MySQL/Postgres ----
  @Column({ type: "simple-json", nullable: true })
  actions?: Record<string, any>[] | null;

  @Column({ type: "simple-json", nullable: true })
  actionValues?: Record<string, any>[] | null;

  @Column({ type: "simple-json", nullable: true })
  purchaseRoas?: Record<string, any>[] | null;

  // (tuỳ chọn) raw để debug nhanh
  @Column({ type: "simple-json", nullable: true })
  raw?: Record<string, any> | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
