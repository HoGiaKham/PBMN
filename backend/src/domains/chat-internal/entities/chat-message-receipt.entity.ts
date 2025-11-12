import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";
import { ChatMessage } from "./chat-message.entity";
import { User } from "src/domains/users/entities/user.entity";

@Entity({ name: "chat_message_receipt" })
export class ChatMessageReceipt {
  @PrimaryColumn("uuid", { name: "message_id" })
  messageId: string;

  @PrimaryColumn("int", { name: "user_id" })
  userId: number;

  @Column({ type: "timestamptz", nullable: true, name: "read_at" })
  readAt?: Date | null;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz", name: "updated_at" })
  updatedAt: Date;

  @ManyToOne(() => ChatMessage, { onDelete: "CASCADE" })
  @JoinColumn({ name: "message_id" })
  message: ChatMessage;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;
}

