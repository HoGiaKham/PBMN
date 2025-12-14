import { Entity, Column, ManyToOne, JoinColumn, Index } from "typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("conversation_ad_click")
@Index("IDX_conversation_ad_click_channel", ["channelId"])
@Index("IDX_conversation_ad_click_psid", ["psid"])
@Index("IDX_conversation_ad_click_adId", ["adId"])
@Index("IDX_conversation_ad_click_timestamp", ["timestamp"])
@Index("IDX_conversation_ad_click_channel_timestamp", [
  "channelId",
  "timestamp",
])
export class ConversationAdClickEntity extends BaseSnowflakeEntity {
  @Column({ name: "psid" })
  psid: string;

  @Column({ type: "uuid", name: "channel_id" })
  channelId: string;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ name: "ad_id" })
  adId: string;

  @Column({ name: "source" })
  source: string;

  @Column({ nullable: true, name: "post_id" })
  postId?: string;

  @Column({ nullable: true, type: "text", name: "ad_title" })
  adTitle?: string;

  @Column({ nullable: true, type: "text", name: "video_url" })
  videoUrl?: string;

  @Column({ nullable: true, type: "text", name: "photo_url" })
  photoUrl?: string;

  @Column({ type: "timestamptz", name: "timestamp" })
  timestamp: Date;
}
