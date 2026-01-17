import { useQuery } from "@tanstack/react-query"
import { getOrderStatistics } from "../services/order.service"
import type { GetOrderStatisticsParams } from "../types/service.types"
import { ORDERS_STATISTICS_KEY } from "@/lib/constants/query-key"
import { queryClientParams } from "@/lib/server"

export function useOrderStatisticsQuery(params?: GetOrderStatisticsParams) {
  return useQuery({
    queryKey: [ORDERS_STATISTICS_KEY, params],
    queryFn: () => getOrderStatistics(params),
    ...queryClientParams,
  })
}
