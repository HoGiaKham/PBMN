import { Column, Entity, Index } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho Telesales Round Robin State
 * Track state của round robin để đảm bảo đồng bộ giữa nhiều instance
 * Mỗi key chỉ có 1 record duy nhất
 */
@Entity("telesales_round_robin_state")
@Index("idx_telesales_round_robin_state_key", ["key"], { unique: true })
export class TelesalesRoundRobinStateEntity extends BaseSnowflakeEntity {
  @Column({ name: "key", length: 100 })
  key: string; // Key để phân biệt các loại round robin (VD: "telesales_task_assignment")
}
