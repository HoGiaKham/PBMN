import { USERS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { getAllUsers } from "../services/user.service"
import type { GetAllUsersRequestDto } from "../dto/get-users.dto"
import type { User } from "../types/user.type"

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
