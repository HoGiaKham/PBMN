import { USERS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { getAllUsers, getUsers } from "../services/user.service"
import type { GetAllUsersRequestDto, FilterUserRequestDto } from "../dto/get-users.dto"
import type { User } from "../types/user.type"
import type { PaginatedResult } from "@/lib/shared/types"

/**
 * Hook lấy tất cả người dùng (không phân trang)
 */
export function useAllUsersQuery(params?: GetAllUsersRequestDto): UseQueryResult<User[], Error> {
  return useQuery<User[], Error>({
    queryKey: [USERS_KEY, params],
    queryFn: async () => {
      const { data } = await getAllUsers(params || {})
      return data || []
    },
    ...queryClientParams,
    staleTime: 5 * 60 * 1000,
  })
}

/**
 * Hook lấy danh sách người dùng với phân trang
 */
export function useUsersQuery(
  params: FilterUserRequestDto,
): UseQueryResult<PaginatedResult<User>, Error> {
  return useQuery<PaginatedResult<User>, Error>({
    queryKey: [USERS_KEY, params],
    queryFn: () => getUsers(params),
    ...queryClientParams,
  })
}
