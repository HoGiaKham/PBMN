import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { UserGroupEntity } from "./user-group.entity";
import { User } from "src/domains/users/entities/user.entity";
import { UserGroupLogAction } from "src/shared/enums/user-group.enums";

/**
 * Entity cho User Group Log
 * Ghi lại lịch sử thay đổi của group
 */
@Entity("user_group_log")
@Index("idx_user_group_log_group_id", ["groupId"]) // Index cho query theo group
@Index("idx_user_group_log_user_id", ["userId"]) // Index cho query theo user
@Index("idx_user_group_log_action", ["action"]) // Index cho filter theo action
@Index(["groupId", "createdAt"]) // Composite index cho query log theo group và thời gian
export class UserGroupLogEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "group_id" })
  groupId: string; // Group được log

  @ManyToOne(() => UserGroupEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "group_id" })
  group: UserGroupEntity;

  @Column({
    type: "enum",
    enum: UserGroupLogAction,
    name: "action",
  })
  action: UserGroupLogAction; // Loại action

  @Column({ type: "uuid", name: "user_id" })
  userId: string; // User thực hiện action

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ type: "text", nullable: true, name: "description" })
  description?: string | null; // Mô tả chi tiết

  /**
   * Metadata bổ sung (lưu thông tin chi tiết hơn nếu cần)
   * VD: { memberId: "...", oldRole: "...", newRole: "..." }
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: Record<string, any> | null;
}

