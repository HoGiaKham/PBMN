import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { type Employee } from "@/features/employee/types"
import { EMPLOYEES_KEY } from "@/lib/constants"
import { getEmployees, getEmployeeById } from "@/features/employee/services/employee-service"
import { type PaginatedResult } from "@/lib/shared/types"
import { type GetEmployeeDto } from "@/features/employee/dto"
import { queryClientParams } from "@/lib/server"

/**
 * Hook lấy danh sách employees có phân trang
 */
export function useEmployeesQuery(
  params: GetEmployeeDto,
): UseQueryResult<PaginatedResult<Employee>, Error> {
  return useQuery<PaginatedResult<Employee>, Error>({
    queryKey: [EMPLOYEES_KEY, params],
    queryFn: () => getEmployees(params),
    ...queryClientParams,
  })
}

/**
 * Hook lấy chi tiết employee theo ID
 */
export function useEmployeeQuery(id?: string): UseQueryResult<Employee, Error> {
  return useQuery<Employee, Error>({
    queryKey: [EMPLOYEES_KEY, id],
    queryFn: () => getEmployeeById(id as string),
    enabled: !!id,
    ...queryClientParams,
  })
}
