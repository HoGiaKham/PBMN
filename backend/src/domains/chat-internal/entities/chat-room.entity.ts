import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  Entity,
  OneToMany,
  PrimaryColumn,
  UpdateDateColumn,
} from "typeorm";
import { ChatMessage } from "./chat-message.entity";
import { ChatParticipant } from "./chat-participant.entity";
import { ChatRoomType } from "./chat-room-type.enum";
import { uuidv7 } from "src/shared/utils/uuid.util";

@Entity({ name: "chat_room" })
export class ChatRoom {
  @PrimaryColumn("uuid")
  id: string;

  @Column({ type: "enum", enum: ChatRoomType })
  type: ChatRoomType;

  @Column({ type: "varchar", length: 150, nullable: true })
  name?: string | null;

  @Column({ nullable: true, type: "text" })
  description?: string | null;

  @Column({ type: "int" })
  createdById: number;

  @Column({ type: "timestamptz", nullable: true })
  lastMessageAt?: Date | null;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;

  @DeleteDateColumn({ type: "timestamptz", nullable: true })
  deletedAt?: Date | null;

  @OneToMany(() => ChatParticipant, (participant) => participant.room, {
    cascade: false,
  })
  participants: ChatParticipant[];

  @OneToMany(() => ChatMessage, (message) => message.room, {
    cascade: false,
  })
  messages: ChatMessage[];

  @BeforeInsert()
  assignId() {
    this.id = uuidv7();
  }
}

