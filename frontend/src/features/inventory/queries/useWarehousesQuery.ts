import { useQuery } from "@tanstack/react-query"
import { getAllWarehouses } from "../services/warehouse-service"
import type { GetAllWarehousesParams } from "../services/warehouse-service"
import { queryClientParams } from "@/lib/server"

export function useWarehousesQuery(params?: GetAllWarehousesParams) {
  return useQuery({
    queryKey: ["warehouses", params],
    queryFn: () => getAllWarehouses(params),
    ...queryClientParams,
    staleTime: 5000,
  })
}