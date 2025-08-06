import { getAllAccounts } from '@/features/account/services/account-service';
import { Account } from '@/features/account/types';
import { ACCOUNTS_QUERY_KEY } from '@/lib/constants';
import { useQuery, UseQueryResult } from '@tanstack/react-query';

export function useAccountsQuery(): UseQueryResult<Account[], Error> {
  return useQuery<Account[], Error>({
    queryKey: [ACCOUNTS_QUERY_KEY],
    queryFn: () => getAllAccounts(),
    staleTime: 1000 * 60 * 5,
    retry: 1, // thử lại 1 lần nếu lỗi
    refetchOnWindowFocus: false, // không tự động fetch lại khi chuyển tab
  });
}
