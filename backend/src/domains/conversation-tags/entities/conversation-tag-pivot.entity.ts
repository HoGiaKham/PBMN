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

  @Column()
  conversationId: number; // Foreign key tới conversation (generic)

  @Column()
  tagId: number;

  @ManyToOne(() => TagEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "tagId" })
  tag: TagEntity;

  @Column({ nullable: true })
  assignedBy?: number; // User nào đã gắn tag này

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assignedBy" })
  assignedByUser?: User;

  @CreateDateColumn({ type: "timestamptz" })
  createdAt: Date;
}
