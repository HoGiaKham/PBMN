import { getWorkflowsForAdChannel } from "@/features/channel/services/ad-channel-workflow.service"
import { Workflow } from "@/features/workflow/types"
import { ADCHANNEL_WORKFLOWS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

// Constant query key

/**
 * Hook lấy danh sách workflows gán vào một adChannel
 */
export function useWorkflowsForAdChannelQuery(
  adChannelId: number,
): UseQueryResult<Workflow[], Error> {
  return useQuery<Workflow[], Error>({
    queryKey: [ADCHANNEL_WORKFLOWS_KEY, adChannelId],
    queryFn: () => getWorkflowsForAdChannel(adChannelId),
    enabled: !!adChannelId,
    ...queryClientParams,
  })
}
