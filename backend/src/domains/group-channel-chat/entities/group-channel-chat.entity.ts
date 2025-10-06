import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToMany,
  JoinTable,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from "typeorm";
import { Channel } from "src/domains/channels/entities/channel.entity";

@Entity("group_channel_chat")
export class GroupChannelChat {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  @Index() // ✅ đánh index cho userId để query nhanh theo user
  userId: number;

  @Column()
  name: string;

  @Column({ nullable: true })
  description?: string;

  @ManyToMany(() => Channel, { cascade: true })
  @JoinTable({
    name: "group_channel_channels",
    joinColumn: { name: "group_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "channel_id", referencedColumnName: "id" },
  })
  channels: Channel[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
