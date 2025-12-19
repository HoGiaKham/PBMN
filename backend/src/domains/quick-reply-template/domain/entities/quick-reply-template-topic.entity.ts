import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { QuickReplyTemplateEntity } from "./quick-reply-template.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho Topic (chủ đề) của Quick Reply Templates
 * Mỗi topic thuộc về 1 channel và chứa nhiều templates
 */
@Entity("quick_reply_template_topic")
@Index(["name", "channelId"], { unique: true })
export class QuickReplyTemplateTopicEntity extends BaseSnowflakeEntity {
  @Column({ length: 255, name: "name" })
  name: string; // Tên topic (VD: "Chào hỏi", "Tư vấn sản phẩm", "Giải đáp thắc mắc")

  @Column({ length: 7, default: "#3B82F6", name: "color" })
  color: string; // Màu topic (hex color)

  @Column({ type: "uuid", name: "channel_id" })
  channelId: string;

  @ManyToOne(() => Channel, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  // Relations
  @OneToMany(() => QuickReplyTemplateEntity, (template) => template.topic)
  templates: QuickReplyTemplateEntity[];

  @Column({ type: "uuid", nullable: true, name: "created_by" })
  createdBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  creator?: User;
}
