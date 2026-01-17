import { getAllAdChannels } from "@/features/channel/services/ad-channel-service"
import type { AdChannel, GetChannelsParams } from "@/features/channel/types"
import { AD_CHANNELS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useAdChannelsQuery(
  params?: GetChannelsParams,
  options?: { enabled?: boolean },
): UseQueryResult<AdChannel[], Error> {
  return useQuery<AdChannel[], Error>({
    queryKey: [AD_CHANNELS_KEY, params],
    queryFn: () => getAllAdChannels(params),
    enabled: options?.enabled !== false, // Default enabled, nhưng có thể disable
    ...queryClientParams,
  })
}
