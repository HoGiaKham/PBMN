import type { CommissionType, KpiConfig } from "../types/employee-flow-commission.type"

export interface CreateEmployeeFlowCommissionDto {
  employeeId: string
  flowId: string
  commissionType: CommissionType
  commissionValue: number
  kpiConfig?: KpiConfig
  isActive?: boolean
  notes?: string
}
