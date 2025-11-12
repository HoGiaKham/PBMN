import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "src/domains/users/entities/user.entity";
import { BaseTimestampEntity } from "src/shared/entities/base-timestamp.entity";

/**
 * Entity cho internal comments của conversation
 * Sử dụng chung cho tất cả loại conversations (Facebook, Zalo, etc)
 * Comments chỉ hiển thị cho internal users, không gửi cho khách hàng
 */
@Entity("conversation_comment")
@Index(["conversationId", "createdAt"]) // Index để query nhanh
export class ConversationCommentEntity extends BaseTimestampEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "conversation_id" })
  conversationId: number; // Foreign key tới conversation (generic)

  @Column({ type: "text", name: "content" })
  content: string; // Nội dung comment

  @Column({ name: "created_by" })
  createdBy: number;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "created_by" })
  creator: User;
}
