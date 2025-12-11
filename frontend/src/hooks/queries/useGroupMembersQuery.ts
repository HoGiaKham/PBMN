import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import type { UserGroupMember } from "@/features/user-group/types"
import { USER_GROUPS_KEY } from "@/lib/constants"
import { getGroupMembers } from "@/features/user-group/services/user-group-service"
import { queryClientParams } from "@/lib/server"

/**
 * Hook lấy danh sách members của group
 */
export function useGroupMembersQuery(groupId?: string): UseQueryResult<UserGroupMember[], Error> {
  return useQuery<UserGroupMember[], Error>({
    queryKey: [USER_GROUPS_KEY, groupId, "members"],
    queryFn: () => getGroupMembers(groupId as string),
    enabled: !!groupId,
    ...queryClientParams,
  })
}
