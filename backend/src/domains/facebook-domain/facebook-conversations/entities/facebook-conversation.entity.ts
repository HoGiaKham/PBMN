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

@Entity("facebook_conversation")
@Unique(["conversationId", "channelId"])
@Index("IDX_fb_conversation_channel_lastMessageAt", [
  "channelId",
  "lastMessageAt",
])
export class FacebookConversationEntity {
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

  @Column({ type: "timestamp", nullable: true })
  lastMessageAt?: Date;

  @Column({ default: false })
  isRead: boolean;

  @Column({ default: false })
  isArchived: boolean;

  @Column()
  channelId: number;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column({ nullable: true })
  assigneeId?: number;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "assigneeId" })
  assignee?: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
