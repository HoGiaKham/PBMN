// src/features/facebook-ad-actions/hooks/useAdActionLogsQuery.ts
import type { GetAdActionLogsDto } from "@/features/marketing/facebook-ad-action/dto/get-ad-action-logs.dto"
import { getAdActionLogs } from "@/features/marketing/facebook-ad-action/services/ad-actions.service"
import type { AdActionLog } from "@/features/marketing/facebook-ad-action/types/ad-action-log"
import { AD_ACTION_LOGS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

/**
 * Hook lấy danh sách log có phân trang + filter
 */
export function useAdActionLogsQuery(
  params: Partial<GetAdActionLogsDto> = {},
): UseQueryResult<PaginatedResult<AdActionLog>, Error> {
  return useQuery({
    queryKey: [AD_ACTION_LOGS_KEY, params],
    queryFn: () => getAdActionLogs(params),
    ...queryClientParams,
  })
}
