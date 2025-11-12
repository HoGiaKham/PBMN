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
 * Entity cho internal comments của conversation
 * Sử dụng chung cho tất cả loại conversations (Facebook, Zalo, etc)
 * Comments chỉ hiển thị cho internal users, không gửi cho khách hàng
 */
@Entity("conversation_comment")
@Index(["conversationId", "createdAt"]) // Index để query nhanh
export class ConversationCommentEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  conversationId: number; // Foreign key tới conversation (generic)

  @Column({ type: "text" })
  content: string; // Nội dung comment

  @Column()
  createdBy: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "createdBy" })
  creator: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ type: "timestamptz" })
  updatedAt: Date;
}
