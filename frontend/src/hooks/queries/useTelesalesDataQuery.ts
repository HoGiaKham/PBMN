import { useQuery, UseQueryResult } from "@tanstack/react-query"
import { TelesalesUserSettings, TaskStatistics } from "@/features/telesales/types"
import { User } from "@/features/user/types"
import { getTelesalesUserSettings, getTaskStatistics } from "@/features/telesales/services/telesales-task.service"
import { httpRequest, buildQueryParams } from "@/lib/server"
import { queryClientParams } from "@/lib/server"

const TELESALES_USER_SETTINGS_KEY = "telesales-user-settings"
const TELESALES_STATISTICS_KEY = "telesales-statistics"
const USERS_KEY = "users"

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

/**
 * Hook lấy settings cho user hiện tại (có cache)
 * Bao gồm: groups, flows, users trong groups, và activity mapping
 */
export function useTelesalesUserSettingsQuery(): UseQueryResult<TelesalesUserSettings, Error> {
  return useQuery<TelesalesUserSettings, Error>({
    queryKey: [TELESALES_USER_SETTINGS_KEY],
    queryFn: () => getTelesalesUserSettings(),
    staleTime: 5 * 60 * 1000, // 5 phút
    ...queryClientParams,
  })
}

/**
 * Hook lấy thống kê số lượng task theo status
 */
export function useTaskStatisticsQuery(): UseQueryResult<TaskStatistics, Error> {
  return useQuery<TaskStatistics, Error>({
    queryKey: [TELESALES_STATISTICS_KEY],
    queryFn: () => getTaskStatistics(),
    staleTime: 1 * 60 * 1000, // 1 phút
    ...queryClientParams,
  })
}

