import { Column, Entity, Index } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho Telesales Round Robin User Assignment
 * Track thời gian nhận task cuối cùng của mỗi user trong mỗi key (LRA - Least Recently Assigned)
 * Mỗi record đại diện cho 1 user trong 1 key
 */
@Entity("telesales_round_robin_user_assignment")
@Index("idx_telesales_round_robin_user_assignment_key_user", ["key", "userId"], {
  unique: true,
}) // Composite unique để đảm bảo chỉ có 1 record cho mỗi (key, userId)
export class TelesalesRoundRobinUserAssignmentEntity extends BaseSnowflakeEntity {
  @Column({ name: "key", length: 100 })
  key: string; // Key để phân biệt các loại round robin (VD: "telesales_task_assignment")

  @Column({ type: "uuid", name: "user_id" })
  userId: string; // User ID được assign task

  /**
   * Thời gian nhận task cuối cùng của user này (LRA - Least Recently Assigned)
   * NULL nếu user chưa từng nhận task
   */
  @Column({ type: "timestamptz", nullable: true, name: "last_assigned_at" })
  lastAssignedAt?: Date | null;
}

