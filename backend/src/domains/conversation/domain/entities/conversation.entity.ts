import { Entity, Column, ManyToOne, JoinColumn, Unique, Index } from "typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { PhoneNumberVariants } from "src/common/helper/handle-phone-number.helper";

@Entity("conversation")
@Unique("UQ_conversation_conversation_id_channel", [
  "conversationId",
  "channelId",
])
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
export class ConversationEntity extends BaseSnowflakeEntity {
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

  @Column({ type: "uuid", name: "channel_id" })
  channelId: string;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ type: "json", nullable: true, name: "seen_by" })
  seenBy?: {
    userId: string;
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

  @Column({
    type: "jsonb",
    nullable: true,
    name: "phone_numbers",
    default: [],
  })
  phoneNumbers?: PhoneNumberVariants | null;

  @Column({ type: "jsonb", nullable: true, name: "referral", default: [] })
  referral?: {
    source?: string;
    adId?: string;
    postId?: string;
    commentId?: string;
    createdTime?: Date;
  }[];

  @Column({ type: "uuid", nullable: true, name: "assigned_user_id" })
  assignedUserId?: string;

  @Column({ type: "uuid", nullable: true, name: "assigned_by_user_id" })
  assignedByUserId?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_user_id" })
  assignedUser?: User;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_by_user_id" })
  assignedByUser?: User;

  @Column({ default: false, name: "is_blocked" })
  isBlocked: boolean;
}
