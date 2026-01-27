import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { Employee } from "@/features/employee/types/employee.type"
import type { TelesalesFlowAssignment } from "./telesales-flow-assignment.type"

export enum CommissionType {
  TOTAL_ORDERS = "total_orders", // Tính theo tổng đơn
  PERCENTAGE = "percentage", // Tính theo phần trăm
}

export interface KpiConfig {
  minOrders?: number // Số đơn tối thiểu
  minRevenue?: number // Doanh thu tối thiểu
  targetOrders?: number // Mục tiêu số đơn
  targetRevenue?: number // Mục tiêu doanh thu
  bonusRate?: number // Tỷ lệ thưởng khi đạt KPI
  [key: string]: any // Cho phép mở rộng
}

export interface EmployeeFlowCommission extends IdentifiableEntity, TimestampedEntity {
  employeeId: string
  employee?: Employee
  flowId: string
  flow?: TelesalesFlowAssignment
  commissionType: CommissionType
  commissionValue: number
  kpiConfig?: KpiConfig | null
  isActive: boolean
  createdBy: string
  notes?: string | null
}
