import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  Unique,
} from "typeorm";
import { BaseSnowflakeEntity } from "src/shared/entities/base-snowflake.entity";
import { EmployeeEntity } from "src/domains/employees/domain/entities/employee.entity";
import { TelesalesFlowAssignmentEntity } from "./telesales-flow-assignment.entity";

/**
 * Enum cho loại hoa hồng
 */
export enum CommissionType {
  TOTAL_ORDERS = "total_orders", // Tính theo tổng đơn
  PERCENTAGE = "percentage", // Tính theo phần trăm
}

/**
 * Interface cho cấu hình KPI
 */
export interface KpiConfig {
  minOrders?: number; // Số đơn tối thiểu
  minRevenue?: number; // Doanh thu tối thiểu
  targetOrders?: number; // Mục tiêu số đơn
  targetRevenue?: number; // Mục tiêu doanh thu
  bonusRate?: number; // Tỷ lệ thưởng khi đạt KPI
  [key: string]: any; // Cho phép mở rộng
}

/**
 * Entity cho cấu hình hoa hồng và KPI của nhân viên trong flow
 * Quan hệ Many-to-Many giữa Employee và Flow
 */
@Entity("employee_flow_commissions")
@Unique("uq_employee_flow", ["employeeId", "flowId"]) // Mỗi employee chỉ có 1 config trong 1 flow
@Index("idx_employee_flow_employee", ["employeeId"])
@Index("idx_employee_flow_flow", ["flowId"])
export class EmployeeFlowCommissionEntity extends BaseSnowflakeEntity {
  @Column({ type: "uuid", name: "employee_id" })
  employeeId: string; // ID nhân viên

  @ManyToOne(() => EmployeeEntity, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "employee_id" })
  employee: EmployeeEntity;

  @Column({ type: "uuid", name: "flow_id" })
  flowId: string; // ID flow

  @ManyToOne(
    () => TelesalesFlowAssignmentEntity,
    { nullable: false, onDelete: "CASCADE" },
  )
  @JoinColumn({ name: "flow_id" })
  flow: TelesalesFlowAssignmentEntity;

  @Column({
    type: "enum",
    enum: CommissionType,
    name: "commission_type",
    default: CommissionType.PERCENTAGE,
  })
  commissionType: CommissionType; // Loại hoa hồng

  @Column({ type: "decimal", precision: 10, scale: 2, name: "commission_value" })
  commissionValue: number; // Giá trị hoa hồng (số tiền hoặc phần trăm)

  @Column({
    type: "jsonb",
    name: "kpi_config",
    nullable: true,
  })
  kpiConfig?: KpiConfig | null; // Cấu hình KPI

  @Column({ type: "boolean", default: true, name: "is_active" })
  isActive: boolean; // Trạng thái active

  @Column({ type: "uuid", name: "created_by" })
  createdBy: string; // User tạo

  @Column({ type: "text", nullable: true, name: "notes" })
  notes?: string; // Ghi chú
}
