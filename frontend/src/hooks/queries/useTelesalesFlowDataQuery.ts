import { getAllTelesalesFlowData } from "@/features/telesales-flow-data"
import type { TelesalesFlowData } from "@/features/telesales-flow-data"
import type { GetTelesalesFlowDataParams } from "@/features/telesales-flow-data"
import type { PaginatedResult } from "@/lib/shared/types"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { TELESALES_FLOW_DATA_KEY } from "@/lib/constants/query-key"

export function useTelesalesFlowDataQuery(
  params?: GetTelesalesFlowDataParams,
): UseQueryResult<PaginatedResult<TelesalesFlowData>, Error> {
  return useQuery<PaginatedResult<TelesalesFlowData>, Error>({
    queryKey: [TELESALES_FLOW_DATA_KEY, params],
    queryFn: () => getAllTelesalesFlowData(params),
    ...queryClientParams,
  })
}


