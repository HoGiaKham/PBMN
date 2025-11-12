import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";
import { ChatRoom } from "./chat-room.entity";
import { User } from "src/domains/users/entities/user.entity";
import { uuidv7 } from "src/shared/utils/uuid.util";

@Entity({ name: "chat_message" })
export class ChatMessage {
  @PrimaryColumn("uuid")
  id: string;

  @Column({ type: "uuid", name: "room_id" })
  roomId: string;

  @Column({ type: "int", name: "sender_id" })
  senderId: number;

  @Column({ type: "text" })
  content: string;

  @Column({ type: "varchar", length: 32, default: "TEXT" })
  messageType: string;

  @Column({ type: "json", nullable: true })
  metadata?: Record<string, unknown> | null;

  @ManyToOne(() => ChatRoom, (room) => room.messages, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "room_id" })
  room: ChatRoom;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: "sender_id" })
  sender: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;

  @BeforeInsert()
  assignId() {
    this.id = uuidv7();
  }
}

