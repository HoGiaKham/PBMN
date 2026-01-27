import type { CommissionType, KpiConfig } from "../types/employee-flow-commission.type"

export interface UpdateEmployeeFlowCommissionDto {
  commissionType?: CommissionType
  commissionValue?: number
  kpiConfig?: KpiConfig | null
  isActive?: boolean
  notes?: string
}
