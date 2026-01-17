import { getSchedulers } from "@/features/workflow/services/workflow.service"
import type { SchedulerJobInfo } from "@/features/workflow/types"
import { SCHEDULER_JOBS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

// constant query key
/**
 * Hook lấy toàn bộ scheduler jobs
 */
export function useSchedulerJobsQuery(): UseQueryResult<SchedulerJobInfo[], Error> {
  return useQuery<SchedulerJobInfo[], Error>({
    queryKey: [SCHEDULER_JOBS_KEY],
    queryFn: () => getSchedulers(),
    ...queryClientParams,
  })
}
