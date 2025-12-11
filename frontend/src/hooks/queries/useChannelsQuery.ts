import type { AllowedChannelDto } from "@/features/channel/dto/allowed-channel.dto"
import { getAllChannels, getAllowedChannels } from "@/features/channel/services/channel-service"
import type { Channel, GetAllowedChannelsParams, GetChannelsParams } from "@/features/channel/types"
import { ALLOWED_CHANNELS_KEY, CHANNELS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

export function useChannelsQuery(params?: GetChannelsParams): UseQueryResult<Channel[], Error> {
  return useQuery<Channel[], Error>({
    queryKey: [CHANNELS_KEY, params],
    queryFn: () => getAllChannels(params),
    ...queryClientParams,
  })
}

export function useAllowedChannelsQuery({ accountId, adChannelId }: GetAllowedChannelsParams) {
  return useQuery<AllowedChannelDto[], Error>({
    queryKey: [ALLOWED_CHANNELS_KEY, accountId ?? null, adChannelId ?? null],
    queryFn: () => {
      // Thiếu param -> không gọi API, trả rỗng
      if (accountId == null || adChannelId == null) {
        return Promise.resolve([] as AllowedChannelDto[])
      }
      // Đủ param -> gọi API thật
      return getAllowedChannels(accountId, adChannelId)
    },
    placeholderData: [] as AllowedChannelDto[],
    ...queryClientParams,
  })
}
