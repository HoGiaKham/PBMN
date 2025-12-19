import { Column, Entity, JoinColumn, ManyToOne } from "typeorm";
import { ChatRoom } from "./chat-room.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity({ name: "chat_message" })
export class ChatMessage extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "room_id" })
  roomId: string;

  @Column({ type: "uuid", name: "sender_id" })
  senderId: string;

  @Column({ type: "text", name: "content" })
  content: string;

  @Column({
    type: "varchar",
    length: 32,
    default: "TEXT",
    name: "message_type",
  })
  messageType: string;

  @Column({ type: "json", nullable: true, name: "metadata" })
  metadata?: Record<string, unknown> | null;

  @ManyToOne(() => ChatRoom, (room) => room.messages, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "room_id" })
  room: ChatRoom;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: "sender_id" })
  sender: User;
}
