// useUsersQuery.ts
import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { FilterUserRequestDto } from '@/features/user/types';
import { PaginationResult } from '@/types/pagination-result';
import { User } from '@/features/user/types';
import { USERS_QUERY_KEY } from '@/constants';
import { getUsers } from '@/features/user/services/userService';

export function useUsersQuery(
  params: FilterUserRequestDto
): UseQueryResult<PaginationResult<User>, Error> {
  return useQuery<PaginationResult<User>, Error>({
    queryKey: [USERS_QUERY_KEY, params],
    queryFn: () => getUsers(params),
    staleTime: 1000 * 60 * 5,
    retry: 1, // thử lại 1 lần nếu lỗi
    refetchOnWindowFocus: false, // không tự động fetch lại khi chuyển tab
    // enabled: !!params, // nếu cần ngăn không fetch khi params thiếu
  });
}
