// useUsersQuery.ts
import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import type { User } from "@/features/user/types"
import { USERS_KEY } from "@/lib/constants"
import { getUsers } from "@/features/user/services/user-service"
import type { PaginatedResult } from "@/lib/shared/types"
import type { FilterUserRequestDto } from "@/features/user/dto"
import { queryClientParams } from "@/lib/server"

export function useUsersQuery(
  params: FilterUserRequestDto,
): UseQueryResult<PaginatedResult<User>, Error> {
  return useQuery<PaginatedResult<User>, Error>({
    queryKey: [USERS_KEY, params],
    queryFn: () => getUsers(params),
    ...queryClientParams,
  })
}
