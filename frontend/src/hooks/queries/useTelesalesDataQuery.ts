import {
  getTaskStatistics,
  getTelesalesUserSettings,
  getUserChannelsAndFlowData,
} from "@/features/telesales/services/telesales-task.service"
import type { TaskStatistics, TelesalesUserSettings } from "@/features/telesales/types"
import {
  TELESALES_STATISTICS_KEY,
  TELESALES_USER_SETTINGS_KEY,
  USER_CHANNELS_AND_FLOW_DATA_KEY,
} from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

/**
 * Hook lấy settings cho user hiện tại (có cache)
 * Bao gồm: groups, flows, users trong groups, và activity mapping
 * @param skipProducts - Nếu true, bỏ qua việc lấy products (dùng cho marketing page)
 */
export function useTelesalesUserSettingsQuery(
  skipProducts: boolean = false,
): UseQueryResult<TelesalesUserSettings, Error> {
  return useQuery<TelesalesUserSettings, Error>({
    queryKey: [TELESALES_USER_SETTINGS_KEY, skipProducts ? "no-products" : "with-products"],
    queryFn: () => getTelesalesUserSettings(skipProducts),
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

/**
 * Hook lấy channels và flow_data của user hiện tại (cho marketing page)
 */
export function useUserChannelsAndFlowDataQuery(): UseQueryResult<
  {
    channels: Array<{
      channelId: string
      providerId: string
      providerName: string
      flowId?: string
      flowName?: string
    }>
    flowData: Array<{
      id: string
      name?: string | null
      type: string
      flowId?: string
      flowName?: string
      isActive: boolean
      approveStatus: string
      metadata?: Record<string, any> | null
    }>
  },
  Error
> {
  return useQuery({
    queryKey: [USER_CHANNELS_AND_FLOW_DATA_KEY],
    queryFn: () => getUserChannelsAndFlowData(),
    staleTime: 5 * 60 * 1000, // 5 phút
    ...queryClientParams,
  })
}
