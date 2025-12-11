import {
  getTaskStatistics,
  getTelesalesUserSettings,
} from "@/features/telesales/services/telesales-task.service"
import type { TaskStatistics, TelesalesUserSettings } from "@/features/telesales/types"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

const TELESALES_USER_SETTINGS_KEY = "telesales-user-settings"
const TELESALES_STATISTICS_KEY = "telesales-statistics"

/**
 * Hook lấy settings cho user hiện tại (có cache)
 * Bao gồm: groups, flows, users trong groups, và activity mapping
 */
export function useTelesalesUserSettingsQuery(): UseQueryResult<TelesalesUserSettings, Error> {
  return useQuery<TelesalesUserSettings, Error>({
    queryKey: [TELESALES_USER_SETTINGS_KEY],
    queryFn: () => getTelesalesUserSettings(),
    staleTime: 5 * 60 * 1000, // 10 phút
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
