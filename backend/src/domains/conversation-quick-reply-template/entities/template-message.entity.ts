import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { ConversationQuickReplyTemplateEntity } from "./conversation-quick-reply-template.entity";

/**
 * Entity cho từng message trong template
 * Mỗi template có thể có nhiều message, mỗi message có thể là text, attachment hoặc cả hai
 */
@Entity("conversation_quick_reply_template_message")
export class TemplateMessageEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Thông tin message
  @Column({ type: 'text', nullable: true })
  text?: string; // Nội dung tin nhắn (có thể null nếu chỉ là attachment)

  @Column({ type: 'text', nullable: true })
  attachmentUrl?: string; // URL của attachment (có thể null nếu chỉ là text)

  @Column({ length: 100, nullable: true })
  attachmentType?: string; // Loại attachment: image, file, video, audio, document

  @Column({ length: 255, nullable: true })
  attachmentName?: string; // Tên file attachment

  @Column({ type: 'text', nullable: true })
  attachmentMimeType?: string; // MIME type của attachment

  @Column({ type: 'bigint', nullable: true })
  attachmentSize?: number; // Kích thước file (bytes)

  // Thứ tự
  @Column({ default: 0 })
  order: number; // Thứ tự trong template

  // Relation
  @Column('uuid')
  templateId: string;

  @ManyToOne(() => ConversationQuickReplyTemplateEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "templateId" })
  template: ConversationQuickReplyTemplateEntity;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
