import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { queryClientParams } from "@/lib/server"
import { searchTelesalesTasksByMarketing } from "@/features/telesales/services/telesales-task.service"
import type { SearchTelesalesTaskDto, TelesalesTask } from "@/features/telesales/types"
import type { PaginatedResult } from "@/lib/shared/types"
import { TELESALES_TASKS_KEY } from "@/lib/constants/query-key"

/**
 * Hook để query telesales tasks cho marketing page
 */
export function useTelesalesMarketingTasksQuery(
  params?: SearchTelesalesTaskDto,
): UseQueryResult<PaginatedResult<TelesalesTask>, Error> {
  return useQuery<PaginatedResult<TelesalesTask>, Error>({
    queryKey: ["telesales-marketing-tasks", params],
    queryFn: () => searchTelesalesTasksByMarketing(params),
    staleTime: 30 * 1000, // 30 giây
    ...queryClientParams,
  })
}

