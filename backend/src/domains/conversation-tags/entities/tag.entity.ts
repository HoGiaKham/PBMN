import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "src/domains/users/entities/user.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";

/**
 * Entity cho Tag theo channel
 * Mỗi tag thuộc về 1 channel cụ thể
 * Tags có tên giống nhau ở các channel khác nhau sẽ có cùng global_key
 */
@Entity("tags")
@Index("idx_tags_name_channel", ["name", "channelId"], { unique: true }) // Tag name phải unique trong scope của channel
@Index("idx_tags_global_key", ["globalKey"]) // Index cho filter theo global_key
@Index("idx_tags_channel_id", ["channelId"]) // Index cho query theo channel
export class TagEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 50 })
  name: string; // Tên tag (VD: "VIP", "Quan trọng", "Cần xử lý")

  @Column({ length: 100 })
  globalKey: string; // Slug global để group tags có tên giống nhau (VD: "vip", "quan-trong")

  @Column({ length: 7, default: "#3B82F6" })
  color: string; // Màu tag (hex color, VD: "#3B82F6")

  @Column()
  channelId: number; // Tag thuộc về channel nào

  @ManyToOne(() => Channel, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column({ nullable: true })
  createdBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "createdBy" })
  creator?: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
