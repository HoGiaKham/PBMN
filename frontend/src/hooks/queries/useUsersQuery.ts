// useUsersQuery.ts
import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { User } from '@/features/user/types';
import { USERS_QUERY_KEY } from '@/lib/constants';
import { getUsers } from '@/features/user/services/user-service';
import { PaginationResult } from '@/lib/types';
import { FilterUserRequestDto } from '@/features/user/dto';

export function useUsersQuery(params: FilterUserRequestDto): UseQueryResult<PaginationResult<User>, Error> {
  return useQuery<PaginationResult<User>, Error>({
    queryKey: [USERS_QUERY_KEY, params],
    queryFn: () => getUsers(params),
    staleTime: 1000 * 60 * 5,
    retry: 1,
    refetchOnWindowFocus: false,
  });
}
