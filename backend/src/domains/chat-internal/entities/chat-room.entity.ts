import { Column, DeleteDateColumn, Entity, OneToMany } from "typeorm";
import { ChatMessage } from "./chat-message.entity";
import { ChatParticipant } from "./chat-participant.entity";
import { ChatRoomType } from "./chat-room-type.enum";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity({ name: "chat_room" })
export class ChatRoom extends BaseSnowflakeEntity {
  @Column({ type: "enum", enum: ChatRoomType, name: "type" })
  type: ChatRoomType;

  @Column({ type: "varchar", length: 150, nullable: true, name: "name" })
  name?: string | null;

  @Column({ nullable: true, type: "text", name: "description" })
  description?: string | null;

  @Column({ type: "bigint", name: "created_by_id" })
  createdById: string;

  @Column({ type: "timestamptz", nullable: true, name: "last_message_at" })
  lastMessageAt?: Date | null;

  @DeleteDateColumn({ type: "timestamptz", nullable: true, name: "deleted_at" })
  deletedAt?: Date | null;

  @OneToMany(() => ChatParticipant, (participant) => participant.room, {
    cascade: false,
  })
  participants: ChatParticipant[];

  @OneToMany(() => ChatMessage, (message) => message.room, {
    cascade: false,
  })
  messages: ChatMessage[];
}
