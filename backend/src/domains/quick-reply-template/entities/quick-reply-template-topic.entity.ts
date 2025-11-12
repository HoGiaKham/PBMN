import { Channel } from "src/domains/channels/entities/channel.entity";
import { User } from "src/domains/users/entities/user.entity";
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { QuickReplyTemplateEntity } from "./quick-reply-template.entity";

/**
 * Entity cho Topic (chủ đề) của Quick Reply Templates
 * Mỗi topic thuộc về 1 channel và chứa nhiều templates
 */
@Entity("quick_reply_template_topic")
@Index(["name", "channelId"], { unique: true })
export class QuickReplyTemplateTopicEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ length: 255 })
  name: string; // Tên topic (VD: "Chào hỏi", "Tư vấn sản phẩm", "Giải đáp thắc mắc")

  @Column({ length: 7, default: "#3B82F6" })
  color: string; // Màu topic (hex color)

  @Column()
  channelId: number;

  @ManyToOne(() => Channel, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  // Relations
  @OneToMany(() => QuickReplyTemplateEntity, (template) => template.topic)
  templates: QuickReplyTemplateEntity[];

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
