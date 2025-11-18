import { useQuery, UseQueryResult } from "@tanstack/react-query"
import {
  TelesaleFlowAssignment,
  TelesaleFlowAssignmentDetail,
  AssignmentFlowChannelOption,
  FlowUserSnapshot,
  FlowUserMatrixGroup,
} from "@/features/telesales/types"
import {
  getTelesaleFlowAssignments,
  getTelesaleFlowAssignmentById,
  getAssignableChannels,
  resolveTelesaleFlowUsers,
  getLeadFlowUserMatrix,
} from "@/features/telesales/services/telesale-flow-assignment.service"
import { ResolveTelesaleFlowUsersPayload } from "@/features/telesales/types/telesale-flow-assignment.type"
import { queryClientParams } from "@/lib/server"

export const ASSIGNMENT_FLOW_KEY = "telesale-flow-assignments"

export function useTelesaleFlowAssignmentsQuery(): UseQueryResult<
  TelesaleFlowAssignment[],
  Error
> {
  return useQuery<TelesaleFlowAssignment[], Error>({
    queryKey: [ASSIGNMENT_FLOW_KEY],
    queryFn: () => getTelesaleFlowAssignments(),
    ...queryClientParams,
  })
}

export function useTelesaleFlowAssignmentQuery(
  id?: string,
): UseQueryResult<TelesaleFlowAssignmentDetail, Error> {
  return useQuery<TelesaleFlowAssignmentDetail, Error>({
    queryKey: [ASSIGNMENT_FLOW_KEY, id],
    queryFn: () => getTelesaleFlowAssignmentById(id as string),
    enabled: !!id,
    ...queryClientParams,
  })
}

export function useAssignableChannelsQuery(): UseQueryResult<
  AssignmentFlowChannelOption[],
  Error
> {
  return useQuery<AssignmentFlowChannelOption[], Error>({
    queryKey: [ASSIGNMENT_FLOW_KEY, "available-channels"],
    queryFn: () => getAssignableChannels(),
    ...queryClientParams,
  })
}

export function useResolveTelesaleFlowUsersQuery(
  input?: ResolveTelesaleFlowUsersPayload,
): UseQueryResult<FlowUserSnapshot[], Error> {
  return useQuery<FlowUserSnapshot[], Error>({
    queryKey: [ASSIGNMENT_FLOW_KEY, "resolve-users", input],
    queryFn: () => resolveTelesaleFlowUsers(
      input as ResolveTelesaleFlowUsersPayload,
    ),
    enabled: !!input && input.groupIds.length > 0,
    ...queryClientParams,
  })
}

export function useLeadFlowAssignmentMatrixQuery(): UseQueryResult<
  FlowUserMatrixGroup[],
  Error
> {
  return useQuery<FlowUserMatrixGroup[], Error>({
    queryKey: [ASSIGNMENT_FLOW_KEY, "lead-matrix"],
    queryFn: () => getLeadFlowUserMatrix(),
    ...queryClientParams,
  })
}

