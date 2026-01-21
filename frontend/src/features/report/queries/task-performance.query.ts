import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import { getTelesalesFlowAssignments } from "@/features/telesales/services/telesales-flow-assignment.service"
import { queryClientParams } from "@/lib/server"
import type { TelesalesFlowAssignment } from "@/features/telesales/types"

/**
 * Query hook để lấy danh sách flows (sản phẩm)
 * Tổ chức tương tự accounting queries
 */
export function useTelesalesFlowsQuery(): UseQueryResult<TelesalesFlowAssignment[], Error> {
  return useQuery<TelesalesFlowAssignment[], Error>({
    queryKey: ["telesales-flows"],
    queryFn: async () => {
      const res = await getTelesalesFlowAssignments()
      return res || []
    },
    ...queryClientParams,
  })
}
