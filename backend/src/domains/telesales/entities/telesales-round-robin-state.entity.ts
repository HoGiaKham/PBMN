import { Column, Entity, Index } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho Telesales Round Robin State
 * Track state của round robin để đảm bảo đồng bộ giữa nhiều instance
 */
@Entity("telesales_round_robin_state")
@Index("idx_telesales_round_robin_state_key", ["key"], { unique: true }) // Unique key để đảm bảo chỉ có 1 record cho mỗi key
export class TelesalesRoundRobinStateEntity extends BaseSnowflakeEntity {
  @Column({ name: "key", length: 100, unique: true })
  key: string; // Key để phân biệt các loại round robin (VD: "telesales_task_assignment")

  @Column({ type: "uuid", nullable: true, name: "last_user_id" })
  lastUserId?: string | null; // User ID cuối cùng được assign

  @Column({ type: "int", default: 0, name: "last_index" })
  lastIndex: number; // Index cuối cùng trong danh sách users

  @Column({ type: "timestamptz", nullable: true, name: "last_updated_at" })
  lastUpdatedAt?: Date | null; // Thời gian cập nhật cuối cùng
}

