import { User } from "src/domains/users/entities/user.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { QuickReplyTemplateMessageEntity } from "./quick-reply-template-message.entity";
import { QuickReplyTemplateTopicEntity } from "./quick-reply-template-topic.entity";

/**
 * Entity cho Quick Reply Template theo channel
 * Mỗi template thuộc về 1 channel và có thể thuộc về 1 topic
 */
@Entity("quick_reply_template")
export class QuickReplyTemplateEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  channelId: number; // Template thuộc về channel nào

  @ManyToOne(() => Channel, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "channelId" })
  channel: Channel;

  @Column("uuid", { nullable: true })
  topicId?: string; // Template thuộc topic nào (có thể null)

  @ManyToOne(() => QuickReplyTemplateTopicEntity, (topic) => topic.templates, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "topicId" })
  topic?: QuickReplyTemplateTopicEntity;

  // Relations
  @OneToMany(
    () => QuickReplyTemplateMessageEntity,
    (message) => message.template,
    { cascade: true },
  )
  messages: QuickReplyTemplateMessageEntity[];

  @Column({ default: true })
  isActive: boolean; // Trạng thái hoạt động

  @Column({ default: 0 })
  order: number; // Thứ tự sắp xếp

  // Người tạo và cập nhật
  @Column({ nullable: true })
  createdBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "createdBy" })
  creator?: User;

  @Column({ nullable: true })
  updatedBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "updatedBy" })
  updater?: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
