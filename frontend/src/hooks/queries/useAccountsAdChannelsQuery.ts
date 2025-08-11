import { getAllAccountsWithAdChannels } from '@/features/account/services/account-service';
import { AccountWithAdChannels } from '@/features/account/types';
import { ACCOUNTS_AD_CHANNELS_QUERY_KEY } from '@/lib/constants';
import { useQuery, UseQueryResult } from '@tanstack/react-query';

export function useAccountsWithAdChannelsQuery(): UseQueryResult<AccountWithAdChannels[], Error> {
  return useQuery<AccountWithAdChannels[], Error>({
    queryKey: [ACCOUNTS_AD_CHANNELS_QUERY_KEY],
    queryFn: () => getAllAccountsWithAdChannels(),
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
