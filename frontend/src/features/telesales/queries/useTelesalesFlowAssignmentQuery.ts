import { useQuery, type UseQueryResult } from "@tanstack/react-query"
import type {
  TelesalesFlowAssignment,
  TelesalesFlowAssignmentDetail,
  AssignmentFlowChannelOption,
  AssignmentFlowUserDto,
  FlowUserMatrixGroup,
  ResolveTelesalesFlowUsersPayload,
} from "@/features/telesales/types"
import {
  getTelesalesFlowAssignments,
  getAllTelesalesFlowAssignments,
  getTelesalesFlowAssignmentById,
  getAssignableChannels,
  resolveTelesalesFlowUsers,
  getLeadFlowUserMatrix,
} from "@/features/telesales/services/telesales-flow-assignment.service"
import { queryClientParams } from "@/lib/server"
import { TELESALES_FLOW_ASSIGNMENTS_KEY } from "@/lib/constants"

export function useTelesalesFlowAssignmentsQuery(): UseQueryResult<
  TelesalesFlowAssignment[],
  Error
> {
  return useQuery<TelesalesFlowAssignment[], Error>({
    queryKey: [TELESALES_FLOW_ASSIGNMENTS_KEY],
    queryFn: () => getTelesalesFlowAssignments(),
    ...queryClientParams,
  })
}

export function useAllTelesalesFlowAssignmentsQuery(): UseQueryResult<
  TelesalesFlowAssignment[],
  Error
> {
  return useQuery<TelesalesFlowAssignment[], Error>({
    queryKey: [TELESALES_FLOW_ASSIGNMENTS_KEY, "all"],
    queryFn: () => getAllTelesalesFlowAssignments(),
    ...queryClientParams,
  })
}

export function useTelesalesFlowAssignmentQuery(
  id?: string,
): UseQueryResult<TelesalesFlowAssignmentDetail, Error> {
  return useQuery<TelesalesFlowAssignmentDetail, Error>({
    queryKey: [TELESALES_FLOW_ASSIGNMENTS_KEY, id],
    queryFn: () => getTelesalesFlowAssignmentById(id as string),
    enabled: !!id,
    ...queryClientParams,
  })
}

export function useAssignableChannelsQuery(): UseQueryResult<AssignmentFlowChannelOption[], Error> {
  return useQuery<AssignmentFlowChannelOption[], Error>({
    queryKey: [TELESALES_FLOW_ASSIGNMENTS_KEY, "available-channels"],
    queryFn: () => getAssignableChannels(),
    ...queryClientParams,
  })
}

export function useResolveTelesalesFlowUsersQuery(
  input?: ResolveTelesalesFlowUsersPayload,
): UseQueryResult<AssignmentFlowUserDto[], Error> {
  return useQuery<AssignmentFlowUserDto[], Error>({
    queryKey: [TELESALES_FLOW_ASSIGNMENTS_KEY, "resolve-users", input],
    queryFn: () => resolveTelesalesFlowUsers(input as ResolveTelesalesFlowUsersPayload),
    enabled: !!input && input.groupIds.length > 0,
    ...queryClientParams,
  })
}

export function useLeadFlowAssignmentMatrixQuery(): UseQueryResult<FlowUserMatrixGroup[], Error> {
  return useQuery<FlowUserMatrixGroup[], Error>({
    queryKey: [TELESALES_FLOW_ASSIGNMENTS_KEY, "lead-matrix"],
    queryFn: () => getLeadFlowUserMatrix(),
    ...queryClientParams,
  })
}
