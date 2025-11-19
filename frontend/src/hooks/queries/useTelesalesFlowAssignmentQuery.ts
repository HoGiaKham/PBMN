import { useQuery, UseQueryResult } from "@tanstack/react-query"
import {
  TelesalesFlowAssignment,
  TelesalesFlowAssignmentDetail,
  AssignmentFlowChannelOption,
  AssignmentFlowUserDto,
  FlowUserMatrixGroup,
  ResolveTelesalesFlowUsersPayload,
} from "@/features/telesales/types"
import {
  getTelesalesFlowAssignments,
  getTelesalesFlowAssignmentById,
  getAssignableChannels,
  resolveTelesalesFlowUsers,
  getLeadFlowUserMatrix,
} from "@/features/telesales/services/telesales-flow-assignment.service"
import { queryClientParams } from "@/lib/server"

export const ASSIGNMENT_FLOW_KEY = "telesales-flow-assignments"

export function useTelesalesFlowAssignmentsQuery(): UseQueryResult<
  TelesalesFlowAssignment[],
  Error
> {
  return useQuery<TelesalesFlowAssignment[], Error>({
    queryKey: [ASSIGNMENT_FLOW_KEY],
    queryFn: () => getTelesalesFlowAssignments(),
    ...queryClientParams,
  })
}

export function useTelesalesFlowAssignmentQuery(
  id?: string,
): UseQueryResult<TelesalesFlowAssignmentDetail, Error> {
  return useQuery<TelesalesFlowAssignmentDetail, Error>({
    queryKey: [ASSIGNMENT_FLOW_KEY, id],
    queryFn: () => getTelesalesFlowAssignmentById(id as string),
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

export function useResolveTelesalesFlowUsersQuery(
  input?: ResolveTelesalesFlowUsersPayload,
): UseQueryResult<AssignmentFlowUserDto[], Error> {
  return useQuery<AssignmentFlowUserDto[], Error>({
    queryKey: [ASSIGNMENT_FLOW_KEY, "resolve-users", input],
    queryFn: () => resolveTelesalesFlowUsers(
      input as ResolveTelesalesFlowUsersPayload,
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

