import { getAllLadiPages } from "@/features/ladi-page"
import type { LadiPage } from "@/features/ladi-page"
import type { GetLadiPagesParams } from "@/features/ladi-page"
import type { PaginatedResult } from "@/lib/shared/types"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { LADI_PAGES_KEY } from "@/lib/constants/query-key"

export function useLadiPagesQuery(
  params?: GetLadiPagesParams,
): UseQueryResult<PaginatedResult<LadiPage>, Error> {
  return useQuery<PaginatedResult<LadiPage>, Error>({
    queryKey: [LADI_PAGES_KEY, params],
    queryFn: () => getAllLadiPages(params),
    ...queryClientParams,
  })
}

