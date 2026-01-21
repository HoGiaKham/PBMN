import {
  getAllTelesalesFlowAssignments,
  getAssignableChannels,
  getLeadFlowUserMatrix,
  getTelesalesFlowAssignmentById,
  getTelesalesFlowAssignments,
  resolveTelesalesFlowUsers,
  type GetAllTelesalesFlowAssignmentsParams,
} from "@/features/telesales/services/telesales-flow-assignment.service"
import type {
  AssignmentFlowChannelOption,
  AssignmentFlowUserDto,
  FlowUserMatrixGroup,
  ResolveTelesalesFlowUsersPayload,
  TelesalesFlowAssignment,
  TelesalesFlowAssignmentDetail,
} from "@/features/telesales/types"
import { ALL_TELESALES_FLOW_ASSIGNMENTS_KEY, TELESALES_FLOW_ASSIGNMENTS_KEY } from "@/lib/constants"
import { queryClientParams } from "@/lib/server"
import { useQuery, type UseQueryResult } from "@tanstack/react-query"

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

export function useAllTelesalesFlowAssignmentsQuery(
  params?: GetAllTelesalesFlowAssignmentsParams,
): UseQueryResult<TelesalesFlowAssignment[], Error> {
  return useQuery<TelesalesFlowAssignment[], Error>({
    queryKey: [ALL_TELESALES_FLOW_ASSIGNMENTS_KEY],
    queryFn: () => getAllTelesalesFlowAssignments(params),
    ...queryClientParams,
    staleTime: 1000 * 60 * 60 * 24,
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
