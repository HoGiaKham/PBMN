import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { TelesalesTaskStatusEntity } from "./telesales-task-status.entity";

/**
 * Entity cho Telesales Task Activity (Workflow Configuration)
 * Cấu hình các trạng thái có thể chuyển đổi từ trạng thái hiện tại
 */
@Entity("telesales_task_activity")
@Index("idx_telesales_task_activity_from_status_id", ["fromStatusId"]) // Index cho query theo fromStatus
@Index(["fromStatusId", "toStatusId"], { unique: true }) // Unique constraint cho từng cặp trạng thái
export class TelesalesTaskActivityEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "from_status_id" })
  fromStatusId: string; // Trạng thái hiện tại

  @ManyToOne(() => TelesalesTaskStatusEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "from_status_id" })
  fromStatus: TelesalesTaskStatusEntity;

  @Column({ type: "uuid", name: "to_status_id" })
  toStatusId: string; // Trạng thái có thể chuyển đến

  @ManyToOne(() => TelesalesTaskStatusEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "to_status_id" })
  toStatus: TelesalesTaskStatusEntity;

  @Column({ type: "varchar", length: 255, nullable: true, name: "label" })
  label?: string; // Nhãn hiển thị cho nút chuyển trạng thái (VD: "Gọi lần 1", "Chốt đơn")

  @Column({ type: "int", default: 0, name: "order_index" })
  orderIndex: number; // Thứ tự hiển thị

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean; // Có kích hoạt hay không
}

