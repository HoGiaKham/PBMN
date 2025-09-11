import { getWorkflows } from "@/features/workflow/services/workflow.service"
import { Workflow } from "@/features/workflow/types"
import { WORKFLOWS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

// constant query key
/**
 * Hook lấy toàn bộ workflows
 */
export function useWorkflowsQuery(): UseQueryResult<Workflow[], Error> {
  return useQuery<Workflow[], Error>({
    queryKey: [WORKFLOWS_KEY],
    queryFn: () => getWorkflows(),
    ...queryClientParams,
  })
}
