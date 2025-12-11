import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { type UserGroup } from "@/features/user-group/types"
import { USER_GROUPS_KEY } from "@/lib/constants"
import { getUserGroups, getUserGroupById } from "@/features/user-group/services/user-group-service"
import { type PaginatedResult } from "@/lib/shared/types"
import { type GetUserGroupDto } from "@/features/user-group/dto"
import { queryClientParams } from "@/lib/server"

/**
 * Hook lấy danh sách user groups có phân trang
 */
export function useUserGroupsQuery(
  params: GetUserGroupDto,
): UseQueryResult<PaginatedResult<UserGroup>, Error> {
  return useQuery<PaginatedResult<UserGroup>, Error>({
    queryKey: [USER_GROUPS_KEY, params],
    queryFn: () => getUserGroups(params),
    ...queryClientParams,
  })
}

/**
 * Hook lấy chi tiết user group theo ID
 */
export function useUserGroupQuery(id?: string): UseQueryResult<UserGroup, Error> {
  return useQuery<UserGroup, Error>({
    queryKey: [USER_GROUPS_KEY, id],
    queryFn: () => getUserGroupById(id as string),
    enabled: !!id,
    ...queryClientParams,
  })
}
