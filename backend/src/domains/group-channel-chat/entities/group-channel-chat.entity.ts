import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  JoinTable,
  Index,
} from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

@Index("idx_group_channel_chat_user_id", ["userId"]) // ✅ đánh index cho userId để query nhanh theo user
@Entity("group_channel_chat")
export class GroupChannelChat extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "user_id" })
  userId: number;

  @Column({ name: "name" })
  name: string;

  @ManyToMany(() => Channel, { cascade: true })
  @JoinTable({
    name: "group_channel_channels",
    joinColumn: { name: "group_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "channel_id", referencedColumnName: "id" },
  })
  channels: Channel[];
}
