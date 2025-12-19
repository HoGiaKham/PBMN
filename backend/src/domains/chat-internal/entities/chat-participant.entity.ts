import { Column, Entity, JoinColumn, ManyToOne, Unique } from "typeorm";
import { ChatRoom } from "./chat-room.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

@Entity({ name: "chat_participant" })
@Unique("UQ_chat_participant_room_user", ["roomId", "userId"])
export class ChatParticipant extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "room_id" })
  roomId: string;

  @Column({ type: "uuid", name: "user_id" })
  userId: string;

  @Column({ default: false, name: "is_admin" })
  isAdmin: boolean;

  @ManyToOne(() => ChatRoom, (room) => room.participants, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "room_id" })
  room: ChatRoom;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: "user_id" })
  user: User;
}
