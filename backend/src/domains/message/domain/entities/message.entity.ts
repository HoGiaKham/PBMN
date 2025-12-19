import { Entity, Column, ManyToOne, JoinColumn, Index } from "typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { MessageType } from "src/shared/enums/message.enums";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity("message")
@Index(["messageId"], { unique: true })
export class MessageEntity extends BaseSnowflakeEntity {
  @Column({ name: "message_id" })
  messageId: string; // ID tin nhắn từ Facebook

  @Column({ type: "uuid", name: "conversation_id" })
  conversationId: string;

  @ManyToOne(() => ConversationEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversation_id" })
  conversation: ConversationEntity;

  @Column({ type: "uuid", name: "channel_id" })
  channelId: string;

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

  @Column({ type: "uuid", nullable: true, name: "internal_user_id" })
  internalUserId?: string;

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

  @Column({ type: "jsonb", nullable: true, name: "reply_to" })
  replyTo?: {
    id: string;
    messageId: string;
    snippet: string;
  };

  @Column({ default: false, name: "is_hide" })
  isHide: boolean;

  @Column({ default: false, name: "is_deleted" })
  isDeleted: boolean;

  @Column({ type: "uuid", nullable: true, name: "deleted_by" })
  deletedBy?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "deleted_by" })
  deletedByUser?: User;

  @Column({ default: true, name: "can_reply" })
  canReply: boolean;
}
