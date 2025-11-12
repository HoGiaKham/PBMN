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

  @Column()
  messageId: string; // ID tin nhắn từ Facebook

  @Column()
  conversationId: number;

  @ManyToOne(() => ConversationEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "conversationId" })
  conversation: ConversationEntity;

  @Column()
  channelId: number;

  @ManyToOne(() => Channel, { onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column()
  senderPsid: string;

  @Column({ nullable: true })
  senderName?: string;

  @Column({ type: "text", nullable: true })
  message?: string;

  @Column({ type: "json", nullable: true })
  attachments?: any;

  @Column({ type: "json", nullable: true })
  templates?: any;

  @Column({ default: false })
  fromInternal: boolean;

  @Column({ nullable: true })
  internalUserId?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "internalUserId" })
  internalUser?: User;

  @Column({ type: "timestamptz" })
  sentAt: Date;

  @Column({ type: "enum", enum: ["inbound", "outbound"] })
  direction: "inbound" | "outbound";

  @Column({
    type: "enum",
    enum: MessageType,
    default: MessageType.MESSAGE,
  })
  messageType: MessageType;

  @Column({ default: false })
  isSent: boolean;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
