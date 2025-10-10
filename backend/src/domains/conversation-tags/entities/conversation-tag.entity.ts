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

/**
 * Entity cho tags của conversation
 * Sử dụng chung cho tất cả loại conversations (Facebook, Zalo, etc)
 */
@Entity("conversation_tag")
@Index(["conversationId", "tagName"], { unique: true }) // Mỗi conversation chỉ có 1 tag name duy nhất
export class ConversationTagEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  conversationId: number; // Foreign key tới conversation (generic)

  @Column({ length: 50 })
  tagName: string; // Tên tag (VD: "VIP", "Quan trọng", "Cần xử lý")

  @Column({ length: 7, nullable: true })
  color?: string; // Màu tag (hex color, VD: "#3B82F6")

  @Column({ nullable: true })
  createdBy?: number;

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "createdBy" })
  creator?: User;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}

