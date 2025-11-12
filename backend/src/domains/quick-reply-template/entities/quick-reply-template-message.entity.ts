import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";
import { QuickReplyTemplateEntity } from "./quick-reply-template.entity";

/**
 * Attachment structure - phù hợp với Facebook Send API
 */
export interface MessageAttachment {
  id: number; // ID Upload file
  attachmentId?: string; // Facebook attachment ID
  type: "image" | "video" | "audio" | "file"; // Loại attachment
  url?: string; // URL để preview (optional)
  name?: string; // Tên file (optional)
  mimeType?: string; // MIME type (optional)
  size?: number; // Kích thước bytes (optional)
}

/**
 * Entity cho từng message trong template
 * Mỗi template có thể có nhiều message, mỗi message có thể có text và/hoặc attachments
 */
@Entity("quick_reply_template_message")
export class QuickReplyTemplateMessageEntity {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  // Nội dung tin nhắn
  @Column({ type: "text", nullable: true })
  text?: string; // Nội dung text (có thể null nếu chỉ có attachments)

  // Attachments - lưu dưới dạng JSON array
  // Phù hợp với API sendToFacebook: Array<{ id: string; type: string }>
  @Column({ type: "json", nullable: true })
  attachments?: MessageAttachment[]; // Mảng attachments (có thể null nếu chỉ có text)

  // Thứ tự
  @Column({ default: 0 })
  order: number; // Thứ tự trong template

  // Relation
  @Column("uuid")
  templateId: string;

  @ManyToOne(() => QuickReplyTemplateEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "templateId" })
  template: QuickReplyTemplateEntity;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
