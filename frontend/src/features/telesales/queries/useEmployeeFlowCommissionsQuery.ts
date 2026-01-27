import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { type EmployeeFlowCommission } from "@/features/telesales/types/employee-flow-commission.type"
import { EMPLOYEE_FLOW_COMMISSIONS_KEY } from "@/lib/constants"
import {
  getEmployeeFlowCommissions,
  getEmployeeFlowCommissionById,
} from "@/features/telesales/services/employee-flow-commission.service"
import { type PaginatedResult } from "@/lib/shared/types"
import { type GetEmployeeFlowCommissionDto } from "@/features/telesales/dto"
import { queryClientParams } from "@/lib/server"

/**
 * Hook lấy danh sách employee flow commissions có phân trang
 */
export function useEmployeeFlowCommissionsQuery(
  params: GetEmployeeFlowCommissionDto,
): UseQueryResult<PaginatedResult<EmployeeFlowCommission>, Error> {
  return useQuery<PaginatedResult<EmployeeFlowCommission>, Error>({
    queryKey: [EMPLOYEE_FLOW_COMMISSIONS_KEY, params],
    queryFn: () => getEmployeeFlowCommissions(params),
    ...queryClientParams,
  })
}

/**
 * Hook lấy chi tiết employee flow commission theo ID
 */
export function useEmployeeFlowCommissionQuery(
  id?: string,
): UseQueryResult<EmployeeFlowCommission, Error> {
  return useQuery<EmployeeFlowCommission, Error>({
    queryKey: [EMPLOYEE_FLOW_COMMISSIONS_KEY, id],
    queryFn: () => getEmployeeFlowCommissionById(id as string),
    enabled: !!id,
    ...queryClientParams,
  })
}
