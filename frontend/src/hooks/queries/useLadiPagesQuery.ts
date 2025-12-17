import { getAllLadiPages } from "@/features/ladi-page"
import type { LadiPage } from "@/features/ladi-page"
import type { GetLadiPagesParams } from "@/features/ladi-page"
import type { PaginatedResult } from "@/lib/shared/types"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useLadiPagesQuery(
  params?: GetLadiPagesParams,
): UseQueryResult<PaginatedResult<LadiPage>, Error> {
  return useQuery<PaginatedResult<LadiPage>, Error>({
    queryKey: ["ladi-pages", params],
    queryFn: () => getAllLadiPages(params),
    ...queryClientParams,
  })
}

