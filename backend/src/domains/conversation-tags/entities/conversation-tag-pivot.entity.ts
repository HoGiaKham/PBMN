import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { TagEntity } from "./tag.entity";
import { User } from "src/domains/users/entities/user.entity";

/**
 * Pivot table: Liên kết giữa Conversation và Tag
 * Many-to-Many relationship
 */
@Entity("conversation_tags")
@Index(["conversationId", "tagId"], { unique: true }) // Mỗi conversation chỉ gắn 1 tag 1 lần
export class ConversationTagPivotEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "conversation_id" })
  conversationId: number; // Foreign key tới conversation (generic)

  @Column({ name: "tag_id" })
  tagId: number;

  @ManyToOne(() => TagEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "tag_id" })
  tag: TagEntity;

  @Column({ nullable: true, name: "assigned_by" })
  assignedBy?: number; // User nào đã gắn tag này

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_by" })
  assignedByUser?: User;

  @CreateDateColumn({ type: "timestamptz", name: "created_at" })
  createdAt: Date;
}
