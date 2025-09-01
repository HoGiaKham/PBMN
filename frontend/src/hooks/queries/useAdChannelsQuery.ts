import { getAllAdChannels } from "@/features/channel/services/ad-channel-service"
import { AdChannel, GetChannelsParams } from "@/features/channel/types"
import { AD_CHANNELS_QUERY_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

export function useAdChannelsQuery(params?: GetChannelsParams): UseQueryResult<AdChannel[], Error> {
  return useQuery<AdChannel[], Error>({
    queryKey: [AD_CHANNELS_QUERY_KEY, params],
    queryFn: () => getAllAdChannels(),
    ...queryClientParams,
  })
}
