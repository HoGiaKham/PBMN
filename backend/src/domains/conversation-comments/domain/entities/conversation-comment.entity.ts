import { Entity, Column, ManyToOne, JoinColumn, Index } from "typeorm";
import { User } from "src/domains/users/domain/entities/user.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho internal comments của conversation
 * Sử dụng chung cho tất cả loại conversations (Facebook, Zalo, etc)
 * Comments chỉ hiển thị cho internal users, không gửi cho khách hàng
 */
@Entity("conversation_comment")
@Index(["conversationId", "createdAt"]) // Index để query nhanh
export class ConversationCommentEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "conversation_id" })
  conversationId: string; // Foreign key tới conversation (generic)

  @Column({ type: "text", name: "content" })
  content: string; // Nội dung comment

  @Column({ type: "uuid", name: "created_by" })
  createdBy: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "created_by" })
  creator: User;
}
