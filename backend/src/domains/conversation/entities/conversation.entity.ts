import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  Index,
} from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { User } from "src/domains/users/entities/user.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity("conversation")
@Unique(["conversationId", "channelId"])
@Index("IDX_conversation_channel_lastMessageAt", ["channelId", "lastMessageAt"])
@Index("IDX_conversation_direction", ["direction"])
@Index("IDX_conversation_lastInboundMessageAt", ["lastInboundMessageAt"])
@Index("IDX_conversation_channel_direction", ["channelId", "direction"])
@Index("IDX_conversation_channel_lastInboundMessageAt", [
  "channelId",
  "lastInboundMessageAt",
])
@Index("IDX_conversation_conversationType", ["conversationType"])
@Index("IDX_conversation_channel_conversationType", [
  "channelId",
  "conversationType",
])
export class ConversationEntity extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "conversation_id" })
  conversationId: string;

  @Column({ name: "psid" })
  psid: string;

  @Column({ nullable: true, name: "user_name" })
  userName?: string;

  @Column({ nullable: true, type: "text", name: "snippet" })
  snippet?: string;

  @Column({ default: 0, name: "unread_count" })
  unreadCount: number;

  @Column({ type: "timestamptz", nullable: true, name: "last_message_at" })
  lastMessageAt?: Date;

  @Column({ default: false, name: "is_read" })
  isRead: boolean;

  @Column({ name: "channel_id" })
  channelId: number;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ type: "json", nullable: true, name: "seen_by" })
  seenBy?: {
    userId: number;
    userName: string;
    fullName: string;
    seenAt: Date;
  }[];

  @Column({
    type: "enum",
    enum: ["inbound", "outbound"],
    default: "outbound",
    name: "direction",
  })
  direction: "inbound" | "outbound";

  @Column({
    type: "enum",
    enum: ["inbox", "comment"],
    default: "inbox",
    name: "conversation_type",
  })
  conversationType: "inbox" | "comment";

  @Column({
    type: "timestamptz",
    nullable: true,
    name: "last_inbound_message_at",
  })
  lastInboundMessageAt?: Date;

  @Column({ type: "json", nullable: true, name: "phone_numbers" })
  phoneNumbers?: string[];

  @Column({ type: "json", nullable: true, name: "referral" })
  referral?: {
    source?: string;
    adId?: string;
    postId?: string;
  }[];

  @Column({ nullable: true, name: "assigned_user_id" })
  assignedUserId?: number;

  @Column({ nullable: true, name: "assigned_by_user_id" })
  assignedByUserId?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_user_id" })
  assignedUser?: User;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_by_user_id" })
  assignedByUser?: User;
}
