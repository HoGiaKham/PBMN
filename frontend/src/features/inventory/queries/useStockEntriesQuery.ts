import { useQuery } from "@tanstack/react-query"
import { getAllStockEntries } from "../services/stock-entry-service"
import { queryClientParams } from "@/lib/server"
import type { PaginatedQuery } from "@/lib/shared/types/pagination-result"

export function useStockEntriesQuery(params?: PaginatedQuery) {
  return useQuery({
    queryKey: ["stock-entries", params],
    queryFn: () => getAllStockEntries(params),
    ...queryClientParams, // Config mặc định (keepPreviousData, v.v...)
  })
}