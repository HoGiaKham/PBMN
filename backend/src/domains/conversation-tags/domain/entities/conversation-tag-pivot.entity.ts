import { Entity, Column, ManyToOne, JoinColumn, Index } from "typeorm";
import { TagEntity } from "./tag.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Pivot table: Liên kết giữa Conversation và Tag
 * Many-to-Many relationship
 */
@Entity("conversation_tags")
@Index(["conversationId", "tagId"], { unique: true }) // Mỗi conversation chỉ gắn 1 tag 1 lần
export class ConversationTagPivotEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "conversation_id" })
  conversationId: string; // Foreign key tới conversation (generic)

  @Column({ type: "uuid", name: "tag_id" })
  tagId: string;

  @ManyToOne(() => TagEntity, { onDelete: "CASCADE" })
  @JoinColumn({ name: "tag_id" })
  tag: TagEntity;

  @Column({ type: "uuid", nullable: true, name: "assigned_by" })
  assignedBy?: string; // User nào đã gắn tag này

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "assigned_by" })
  assignedByUser?: User;
}
