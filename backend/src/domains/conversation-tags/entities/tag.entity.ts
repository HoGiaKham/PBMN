import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "src/domains/users/entities/user.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

/**
 * Entity cho Tag theo channel
 * Mỗi tag thuộc về 1 channel cụ thể
 * Tags có tên giống nhau ở các channel khác nhau sẽ có cùng global_key
 */
@Entity("tags")
@Index("idx_tags_name_channel", ["name", "channelId"], { unique: true }) // Tag name phải unique trong scope của channel
@Index("idx_tags_global_key", ["globalKey"]) // Index cho filter theo global_key
@Index("idx_tags_channel_id", ["channelId"]) // Index cho query theo channel
export class TagEntity extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50, name: "name" })
  name: string; // Tên tag (VD: "VIP", "Quan trọng", "Cần xử lý")

  @Column({ length: 100, name: "global_key" })
  globalKey: string; // Slug global để group tags có tên giống nhau (VD: "vip", "quan-trong")

  @Column({ length: 7, default: "#3B82F6", name: "color" })
  color: string; // Màu tag (hex color, VD: "#3B82F6")

  @Column({ name: "channel_id" })
  channelId: number; // Tag thuộc về channel nào

  @ManyToOne(() => Channel, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ nullable: true, name: "created_by" })
  createdBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  creator?: User;
}
