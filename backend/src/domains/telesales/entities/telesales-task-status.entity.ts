import { Column, Entity, Index } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho Telesales Task Status
 * Quản lý các trạng thái của task với thông tin chi tiết
 */
@Entity("telesales_task_status")
@Index("idx_telesales_task_status_code", ["code"], { unique: true }) // Code phải unique
@Index("idx_telesales_task_status_is_active", ["isActive"]) // Index cho filter active
export class TelesalesTaskStatusEntity extends BaseSnowflakeEntity {
  @Column({ name: "code", length: 50, unique: true })
  code: string; // Mã trạng thái (VD: "new_data", "first_call")

  @Column({ name: "label", length: 255 })
  label: string; // Tên hiển thị (VD: "Dữ liệu mới", "Gọi lần 1")

  @Column({ type: "text", nullable: true, name: "description" })
  description?: string; // Mô tả trạng thái

  @Column({ name: "action", length: 100, nullable: true })
  action?: string; // Hành động (VD: "call", "close", "cancel")

  @Column({ type: "int", default: 0, name: "order_index" })
  orderIndex: number; // Thứ tự hiển thị

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean; // Có kích hoạt hay không

  /**
   * Metadata bổ sung (màu sắc, icon, etc.)
   */
  @Column({ type: "jsonb", nullable: true, name: "metadata" })
  metadata?: Record<string, any> | null;
}

