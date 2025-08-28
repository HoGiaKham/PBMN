import { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import { getAllChannels, getAllowedChannels } from "@/features/channel/services/channel-service"
import { Channel, GetAllowedChannelsParams, GetChannelsParams } from "@/features/channel/types"
import { ALLOWED_CHANNELS_QUERY_KEY, CHANNELS_QUERY_KEY } from "@/lib/constants"
import { useQuery, UseQueryResult } from "@tanstack/react-query"

export function useChannelsQuery(params?: GetChannelsParams): UseQueryResult<Channel[], Error> {
  return useQuery<Channel[], Error>({
    queryKey: [CHANNELS_QUERY_KEY, params],
    queryFn: () => getAllChannels(params),
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
  })
}

export function useAllowedChannelsQuery({ accountId, adChannelId }: GetAllowedChannelsParams) {
  return useQuery<AllowedChannelDto[], Error>({
    queryKey: [ALLOWED_CHANNELS_QUERY_KEY, accountId ?? null, adChannelId ?? null],
    queryFn: () => {
      // Thiếu param -> không gọi API, trả rỗng
      if (accountId == null || adChannelId == null) {
        return Promise.resolve([] as AllowedChannelDto[])
      }
      // Đủ param -> gọi API thật
      return getAllowedChannels(accountId, adChannelId)
    },
    placeholderData: [] as AllowedChannelDto[],
    // staleTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })
}
