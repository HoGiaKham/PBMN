import { Column, Entity, Index, ManyToOne, JoinColumn } from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { ApproveStatus } from "src/shared/enums/telesales.enums";
import { TelesalesFlowDataMetadata } from "../types/telesales-flow-data-metadata.type";

/**
 * Enum cho type của TelesalesFlowData
 */
export enum TelesalesFlowDataType {
  HOTLINE = "hotline",
  LADI_PAGE = "ladi_page",
}

/**
 * Entity cho TelesalesFlowData
 * Quản lý nguồn dữ liệu telesales
 */
@Entity("telesales_flow_data")
@Index("idx_telesales_flow_data_user_id", ["userId"]) // Index cho query theo user sở hữu
@Index("idx_telesales_flow_data_flow_id", ["flowId"]) // Index cho query theo flow
@Index("idx_telesales_flow_data_is_active", ["isActive"]) // Index cho filter theo trạng thái hoạt động
@Index("idx_telesales_flow_data_approve_status", ["approveStatus"]) // Index cho filter theo trạng thái phê duyệt
@Index("idx_telesales_flow_data_type", ["type"]) // Index cho filter theo type
@Index("idx_telesales_flow_data_created_at", ["createdAt"]) // Index cho order/filter theo ngày tạo
@Index("idx_telesales_flow_data_approved_by", ["approvedBy"]) // Index cho query theo user đã approve
export class TelesalesFlowDataEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "user_id" })
  userId: string; // ID của user sở hữu data này

  @ManyToOne(() => User)
  @JoinColumn({ name: "user_id" })
  user: User;

  @Column({ name: "name", type: "varchar", nullable: true })
  name?: string; // Tên nguồn dữ liệu (optional)

  @Column({ name: "metadata", type: "jsonb", nullable: true })
  metadata?: TelesalesFlowDataMetadata; // Metadata dạng JSON (có thể chứa link cho ladi-page)

  @Column({ type: "uuid", name: "flow_id", nullable: true })
  flowId?: string; // ID của flow mà data này thuộc về

  @Column({
    name: "type",
    type: "enum",
    enum: TelesalesFlowDataType,
    default: TelesalesFlowDataType.HOTLINE,
  })
  type: TelesalesFlowDataType; // Loại nguồn dữ liệu

  @Column({ name: "is_active", type: "boolean", default: false })
  isActive: boolean; // Trạng thái hoạt động (nhân viên có thể thay đổi)

  @Column({
    name: "approve_status",
    type: "enum",
    enum: ApproveStatus,
    default: ApproveStatus.PENDING,
  })
  approveStatus: ApproveStatus; // Trạng thái phê duyệt: pending, waiting_approval, approved

  @Column({ name: "approve_date", type: "timestamptz", nullable: true })
  approveDate?: Date | null; // Ngày phê duyệt

  @Column({ type: "uuid", name: "approved_by", nullable: true })
  approvedBy?: string | null; // ID của user đã phê duyệt data này
}

