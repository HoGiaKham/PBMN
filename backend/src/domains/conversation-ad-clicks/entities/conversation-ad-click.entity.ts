import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";

@Entity("conversation_ad_click")
@Index("IDX_conversation_ad_click_channel", ["channelId"])
@Index("IDX_conversation_ad_click_psid", ["psid"])
@Index("IDX_conversation_ad_click_adId", ["adId"])
@Index("IDX_conversation_ad_click_timestamp", ["timestamp"])
@Index("IDX_conversation_ad_click_channel_timestamp", [
  "channelId",
  "timestamp",
])
export class ConversationAdClickEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  psid: string;

  @Column()
  channelId: number;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column()
  adId: string;

  @Column()
  source: string;

  @Column({ nullable: true })
  postId?: string;

  @Column({ nullable: true, type: "text" })
  adTitle?: string;

  @Column({ nullable: true, type: "text" })
  videoUrl?: string;

  @Column({ nullable: true, type: "text" })
  photoUrl?: string;

  @Column({ type: "timestamptz" })
  timestamp: Date;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
