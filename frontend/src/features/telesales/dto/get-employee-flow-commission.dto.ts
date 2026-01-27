import type { PaginatedQuery } from "@/lib/shared/types"

export interface GetEmployeeFlowCommissionDto extends PaginatedQuery {
  employeeId?: string
  flowId?: string
  isActive?: boolean
}
