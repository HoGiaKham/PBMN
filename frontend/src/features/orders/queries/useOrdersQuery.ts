import { useQuery } from "@tanstack/react-query"
import { getAllOrders } from "../services/order.service"
import type { GetAllOrdersParams } from "../types/service.types"
import { ORDERS_KEY } from "@/lib/constants/query-key"
import { queryClientParams } from "@/lib/server"

export function useOrdersQuery(params?: GetAllOrdersParams) {
  return useQuery({
    queryKey: [ORDERS_KEY, params],
    queryFn: () => getAllOrders(params),
    ...queryClientParams,
  })
}
