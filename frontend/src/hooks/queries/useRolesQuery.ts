import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import type { Role } from "@/features/role/types"
import { ROLES_KEY } from "@/lib/constants/query-key"
import { getRoles } from "@/features/role/services/role-service"
import { queryClientParams } from "@/lib/server"

/**
 * Hook lấy danh sách roles
 */
export function useRolesQuery(): UseQueryResult<Role[], Error> {
  return useQuery<Role[], Error>({
    queryKey: [ROLES_KEY],
    queryFn: () => getRoles(),
    ...queryClientParams,
  })
}
