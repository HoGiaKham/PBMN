import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { TelesalesTaskEntity } from "./telesales-task.entity";
import { TelesalesTaskStatusEntity } from "./telesales-task-status.entity";
import { TelesalesActivityType } from "src/shared/enums/telesales.enums";

/**
 * Entity cho Telesales Task Log
 * Ghi log mỗi lần có thay đổi workflow hoặc cập nhật task
 */
@Entity("telesales_task_log")
@Index("idx_telesales_task_log_task_id", ["taskId"]) // Index cho query theo task
@Index("idx_telesales_task_log_user_id", ["userId"]) // Index cho query theo user
@Index("idx_telesales_task_log_activity_type", ["activityType"]) // Index cho query theo loại activity
@Index(["taskId", "createdAt"]) // Composite index cho query log theo task và thời gian
export class TelesalesTaskLogEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "task_id" })
  taskId: string; // Task được log

  @ManyToOne(() => TelesalesTaskEntity, {
    nullable: false,
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "task_id" })
  task: TelesalesTaskEntity;

  @Column({
    type: "enum",
    enum: TelesalesActivityType,
    name: "activity_type",
  })
  activityType: TelesalesActivityType; // Loại activity

  @Column({ type: "uuid", nullable: true, name: "from_status_id" })
  fromStatusId?: string | null; // Trạng thái trước đó (nếu là status transition)

  @ManyToOne(() => TelesalesTaskStatusEntity, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "from_status_id" })
  fromStatus?: TelesalesTaskStatusEntity | null;

  @Column({ type: "uuid", nullable: true, name: "to_status_id" })
  toStatusId?: string | null; // Trạng thái mới (nếu là status transition)

  @ManyToOne(() => TelesalesTaskStatusEntity, {
    nullable: true,
    onDelete: "SET NULL",
  })
  @JoinColumn({ name: "to_status_id" })
  toStatus?: TelesalesTaskStatusEntity | null;

  @Column({ type: "uuid", nullable: true, name: "user_id" })
  userId?: string | null; // User thực hiện action (nullable để hỗ trợ system/scheduler actions)

  @ManyToOne(() => User, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "user_id" })
  user?: User | null;

  @Column({ type: "text", nullable: true, name: "description" })
  description?: string | null; // Mô tả chi tiết (VD: note content, reason for change)

  @Column({ type: "boolean", default: false, name: "is_scheduler" })
  isScheduler: boolean; // Đánh dấu log được tạo bởi scheduler (tự động)

  /**
   * Metadata bổ sung cho log (lưu thông tin chi tiết hơn nếu cần)
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: Record<string, any> | null;
}
