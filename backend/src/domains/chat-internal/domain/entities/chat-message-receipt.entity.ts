import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import { ChatMessage } from "./chat-message.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Entity({ name: "chat_message_receipt" })
export class ChatMessageReceipt extends BaseTimestampEntity {
  @PrimaryColumn("uuid", { name: "message_id" })
  messageId: string;

  @PrimaryColumn("uuid", { name: "user_id" })
  userId: string;

  @Column({ type: "timestamptz", nullable: true, name: "read_at" })
  readAt?: Date | null;

  @ManyToOne(() => ChatMessage, { onDelete: "CASCADE" })
  @JoinColumn({ name: "message_id" })
  message: ChatMessage;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;
}
