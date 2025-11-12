import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Unique,
  Index,
} from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { User } from "src/domains/users/entities/user.entity";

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
export class ConversationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  conversationId: string;

  @Column()
  psid: string;

  @Column({ nullable: true })
  userName?: string;

  @Column({ nullable: true, type: "text" })
  snippet?: string;

  @Column({ default: 0 })
  unreadCount: number;

  @Column({ type: "timestamptz", nullable: true })
  lastMessageAt?: Date;

  @Column({ default: false })
  isRead: boolean;

  @Column()
  channelId: number;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column({ type: "json", nullable: true })
  seenBy?: {
    userId: number;
    userName: string;
    fullName: string;
    seenAt: Date;
  }[];

  @Column({ type: "enum", enum: ["inbound", "outbound"], default: "outbound" })
  direction: "inbound" | "outbound";

  @Column({ type: "enum", enum: ["inbox", "comment"], default: "inbox" })
  conversationType: "inbox" | "comment";

  @Column({ type: "timestamptz", nullable: true })
  lastInboundMessageAt?: Date;

  @Column({ type: "json", nullable: true })
  phoneNumbers?: string[];

  @Column({ type: "json", nullable: true })
  referral?: {
    source?: string;
    adId?: string;
    postId?: string;
  }[];

  @Column({ nullable: true })
  assignedUserId?: number;

  @Column({ nullable: true })
  assignedByUserId?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assignedUserId" })
  assignedUser?: User;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assignedByUserId" })
  assignedByUser?: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
