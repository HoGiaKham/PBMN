import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { getTaskPerformance, getReportMarketing } from "../services/report-service"
import { queryClientParams } from "@/lib/server"
import type { TaskPerformanceRequest, TaskPerformanceResponse } from "../types/TaskPerformance.type"

/**
 * Query hook để lấy báo cáo task performance (dashboard)
 */
export function useTaskPerformanceQuery(
  params: TaskPerformanceRequest | null,
): UseQueryResult<TaskPerformanceResponse, Error> {
  return useQuery<TaskPerformanceResponse, Error>({
    queryKey: ["task-performance", params],
    queryFn: async () => {
      if (!params) {
        throw new Error("Params are required")
      }
      return await getTaskPerformance(params)
    },
    enabled: !!params && !!params.fromDate && !!params.toDate,
    ...queryClientParams,
  })
}

/**
 * Query hook để lấy báo cáo task marketing performance
 */
export function useTaskMarketingPerformanceQuery(
  params: TaskPerformanceRequest | null,
): UseQueryResult<TaskPerformanceResponse, Error> {
  return useQuery<TaskPerformanceResponse, Error>({
    queryKey: ["task-marketing-performance", params],
    queryFn: async () => {
      if (!params) {
        throw new Error("Params are required")
      }
      return await getReportMarketing(params)
    },
    enabled: !!params && !!params.fromDate && !!params.toDate,
    ...queryClientParams,
  })
}
