import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  Index,
} from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { User } from "src/domains/users/entities/user.entity";
import { ConversationEntity } from "src/domains/conversation/entities/conversation.entity";
import { MessageType } from "src/shared/enums/message.enums";

@Entity("message")
@Index(["messageId"], { unique: true })
export class MessageEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "message_id" })
  messageId: string; // ID tin nhắn từ Facebook

  @Column({ name: "conversation_id" })
  conversationId: number;

  @ManyToOne(() => ConversationEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversation_id" })
  conversation: ConversationEntity;

  @Column({ name: "channel_id" })
  channelId: number;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ name: "sender_psid" })
  senderPsid: string;

  @Column({ nullable: true, name: "sender_name" })
  senderName?: string;

  @Column({ type: "text", nullable: true, name: "message" })
  message?: string;

  @Column({ type: "json", nullable: true, name: "attachments" })
  attachments?: any;

  @Column({ type: "json", nullable: true, name: "templates" })
  templates?: any;

  @Column({ default: false, name: "from_internal" })
  fromInternal: boolean;

  @Column({ nullable: true, name: "internal_user_id" })
  internalUserId?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "internal_user_id" })
  internalUser?: User;

  @Column({ type: "timestamptz", name: "sent_at" })
  sentAt: Date;

  @Column({ type: "enum", enum: ["inbound", "outbound"], name: "direction" })
  direction: "inbound" | "outbound";

  @Column({
    type: "enum",
    enum: MessageType,
    default: MessageType.MESSAGE,
    name: "message_type",
  })
  messageType: MessageType;

  @Column({ default: false, name: "is_sent" })
  isSent: boolean;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;
}
