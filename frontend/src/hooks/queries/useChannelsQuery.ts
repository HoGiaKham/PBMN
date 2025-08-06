import { getAllChannels } from '@/features/channel/services/channel-service';
import { Channel } from '@/features/channel/types';
import { CHANNELS_QUERY_KEY } from '@/lib/constants';
import { useQuery, UseQueryResult } from '@tanstack/react-query';

export function useChannelsQuery(): UseQueryResult<Channel[], Error> {
  return useQuery<Channel[], Error>({
    queryKey: [CHANNELS_QUERY_KEY],
    queryFn: () => getAllChannels(),
    staleTime: 1000 * 60 * 5,
    retry: 1, // thử lại 1 lần nếu lỗi
    refetchOnWindowFocus: false, // không tự động fetch lại khi chuyển tab
  });
}
