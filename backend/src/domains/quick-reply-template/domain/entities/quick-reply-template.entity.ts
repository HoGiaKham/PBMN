import { User } from "src/domains/users/domain/entities/user.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { Column, Entity, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { QuickReplyTemplateMessageEntity } from "./quick-reply-template-message.entity";
import { QuickReplyTemplateTopicEntity } from "./quick-reply-template-topic.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho Quick Reply Template theo channel
 * Mỗi template thuộc về 1 channel và có thể thuộc về 1 topic
 */
@Entity("quick_reply_template")
export class QuickReplyTemplateEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "channel_id" })
  channelId: string; // Template thuộc về channel nào

  @ManyToOne(() => Channel, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "channel_id" })
  channel: Channel;

  @Column({ type: "uuid", nullable: true, name: "topic_id" })
  topicId?: string | null; // Template thuộc topic nào (có thể null)

  @ManyToOne(() => QuickReplyTemplateTopicEntity, (topic) => topic.templates, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "topic_id" })
  topic?: QuickReplyTemplateTopicEntity;

  // Relations
  @OneToMany(
    () => QuickReplyTemplateMessageEntity,
    (message) => message.template,
    { cascade: true },
  )
  messages: QuickReplyTemplateMessageEntity[];

  @Column({ default: true, name: "is_active" })
  isActive: boolean; // Trạng thái hoạt động

  @Column({ default: 0, name: "order_index" })
  order: number; // Thứ tự sắp xếp

  // Người tạo và cập nhật
  @Column({ type: "uuid", nullable: true, name: "created_by" })
  createdBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "created_by" })
  creator?: User;

  @Column({ type: "uuid", nullable: true, name: "updated_by" })
  updatedBy?: string | null;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updated_by" })
  updater?: User;
}
