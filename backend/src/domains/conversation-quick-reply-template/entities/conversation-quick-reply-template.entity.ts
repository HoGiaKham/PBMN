import { User } from "src/domains/users/entities/user.entity";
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
import { TemplateMessageEntity } from "./template-message.entity";

/**
 * Entity cho Quick Reply Template
 * Lưu trữ các template tin nhắn nhanh cho người dùng
 */
@Entity("conversation_quick_reply_template")
export class ConversationQuickReplyTemplateEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Thông tin template
  @Column({ length: 255 })
  name: string; // Tên template (ví dụ: "Chào hỏi", "Hỏi giá", "Tư vấn sản phẩm")

  @Column({ type: 'text', nullable: true })
  description?: string; // Mô tả template

  // Relations
  @OneToMany(() => TemplateMessageEntity, (message) => message.template, { cascade: true })
  messages: TemplateMessageEntity[];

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

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
