import { Channel } from "src/domains/channels/entities/channel.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import {
  Column,
  Entity,
  Index,
  JoinTable,
  ManyToMany,
} from "typeorm";

@Index("idx_group_channel_chat_user_id", ["userId"])
@Entity("group_channel_chat")
export class GroupChannelChat extends BaseSnowflakeEntity {
  @Column("uuid", { name: "user_id" })
  userId: string;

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
