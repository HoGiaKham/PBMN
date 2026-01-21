import { getWorkflowsForAdChannel } from "@/features/channel/services/ad-channel-workflow.service"
import { type Workflow } from "@/features/workflow/types"
import { ADCHANNEL_WORKFLOWS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

// Constant query key

/**
 * Hook lấy danh sách workflows gán vào một adChannel
 */
export function useWorkflowsForAdChannelQuery(
  adChannelId?: string | null,
): UseQueryResult<Workflow[], Error> {
  const enabled = typeof adChannelId === "string" && adChannelId.length > 0

  return useQuery<Workflow[], Error>({
    queryKey: [ADCHANNEL_WORKFLOWS_KEY, adChannelId ?? null],
    queryFn: () => getWorkflowsForAdChannel(adChannelId!),
    enabled,
    ...queryClientParams,
  })
}
