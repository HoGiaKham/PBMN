import {
  BeforeInsert,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
  UpdateDateColumn,
} from "typeorm";
import { ChatRoom } from "./chat-room.entity";
import { User } from "src/domains/users/entities/user.entity";
import { uuidv7 } from "src/shared/utils/uuid.util";

@Entity({ name: "chat_participant" })
@Unique(["roomId", "userId"])
export class ChatParticipant {
  @PrimaryColumn("uuid")
  id: string;

  @Column({ type: "uuid", name: "room_id" })
  roomId: string;

  @Column({ type: "int", name: "user_id" })
  userId: number;

  @Column({ default: false })
  isAdmin: boolean;

  @ManyToOne(() => ChatRoom, (room) => room.participants, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "room_id" })
  room: ChatRoom;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: "user_id" })
  user: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;

  @BeforeInsert()
  assignId() {
    this.id = uuidv7();
  }
}

