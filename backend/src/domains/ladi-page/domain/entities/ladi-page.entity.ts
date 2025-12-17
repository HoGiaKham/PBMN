import { Column, Entity, Index } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";

/**
 * Entity cho LadiPage
 * Quản lý thông tin các trang LadiPage
 */
@Entity("ladi_pages")
@Index("idx_ladi_pages_link_flow_id", ["link", "flowId"], { unique: true }) // Unique constraint: mỗi link chỉ thuộc 1 flow
@Index("idx_ladi_pages_flow_id", ["flowId"]) // Index cho query theo flow
@Index("idx_ladi_pages_is_active", ["isActive"]) // Index cho filter theo trạng thái hoạt động
@Index("idx_ladi_pages_approved", ["approved"]) // Index cho filter theo trạng thái phê duyệt
@Index("idx_ladi_pages_need_approve", ["needApprove"]) // Index cho filter theo cần phê duyệt
@Index("idx_ladi_pages_created_at", ["createdAt"]) // Index cho order/filter theo ngày tạo
export class LadiPageEntity extends BaseSnowflakeEntity {
  @Column({ name: "link", type: "text" })
  link: string; // Link của trang LadiPage

  @Column({ type: "uuid", name: "flow_id", nullable: true })
  flowId?: string; // ID của flow mà link này thuộc về

  @Column({ name: "name", type: "varchar", nullable: true })
  name?: string; // Tên trang (optional)

  @Column({ name: "description", type: "text", nullable: true })
  description?: string; // Mô tả trang (optional)

  @Column({ name: "is_active", type: "boolean", default: false })
  isActive: boolean; // Trạng thái hoạt động (nhân viên có thể thay đổi)

  @Column({ name: "approved", type: "boolean", default: false })
  approved: boolean; // Đã được phê duyệt bởi quản lý (false: chưa approve, true: đã approve)

  @Column({ name: "need_approve", type: "boolean", default: false })
  needApprove: boolean; // Cần phê duyệt (true: khi nhân viên thay đổi isActive về false, cần quản lý approve lại)

  @Column({ name: "approve_date", type: "timestamptz", nullable: true })
  approveDate?: Date | null; // Ngày phê duyệt
}

