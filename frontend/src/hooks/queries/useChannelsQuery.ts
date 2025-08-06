import { getAllChannels } from '@/features/channel/services/channel-service';
import { Channel, GetChannelsParams } from '@/features/channel/types';
import { CHANNELS_QUERY_KEY } from '@/lib/constants';
import { useQuery, UseQueryResult } from '@tanstack/react-query';

export function useChannelsQuery(params?: GetChannelsParams): UseQueryResult<Channel[], Error> {
  return useQuery<Channel[], Error>({
    queryKey: [CHANNELS_QUERY_KEY, params],
    queryFn: () => getAllChannels(params),
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
