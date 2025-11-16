import { useQuery, UseQueryResult } from "@tanstack/react-query"
import { TelesalesTaskStatus } from "@/features/telesales/types"
import { User } from "@/features/user/types"
import { getAllTelesalesTaskStatuses } from "@/features/telesales/services/telesales-task-status.service"
import { httpRequest, buildQueryParams } from "@/lib/server"
import { queryClientParams } from "@/lib/server"

const TELESALES_STATUSES_KEY = "telesales-statuses"
const USERS_KEY = "users"

/**
 * Hook lấy tất cả statuses (không phân trang) - dùng cho dropdown
 */
export function useTelesalesStatusesQuery(
  isActive?: boolean,
): UseQueryResult<TelesalesTaskStatus[], Error> {
  return useQuery<TelesalesTaskStatus[], Error>({
    queryKey: [TELESALES_STATUSES_KEY, isActive],
    queryFn: () => getAllTelesalesTaskStatuses(isActive),
    ...queryClientParams,
  })
}

/**
 * Hook lấy tất cả users (không phân trang) - dùng cho dropdown
 */
export function useUsersQuery(): UseQueryResult<User[], Error> {
  return useQuery<User[], Error>({
    queryKey: [USERS_KEY, "all"],
    queryFn: async () => {
      // Lấy tất cả users với limit lớn
      const result = await httpRequest<{ data: User[]; total: number }>("/users", {
        method: "GET",
        query: buildQueryParams({ page: 1, limit: 1000 }),
      })
      return result.data || []
    },
    ...queryClientParams,
  })
}

