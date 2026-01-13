import { httpRequest } from "@/lib/server"
import type {
  AssignmentFlowChannelOption,
  TelesalesFlowAssignment,
  TelesalesFlowAssignmentDetail,
  CreateTelesalesFlowAssignmentPayload,
  ResolveTelesalesFlowUsersPayload,
  UpdateTelesalesFlowAssignmentPayload,
  AssignmentFlowUserDto,
  FlowUserMatrixGroup,
  ChannelLookupResponse,
} from "../types"
 

export async function getTelesalesFlowAssignments(): Promise<TelesalesFlowAssignment[]> {
  return httpRequest("/telesales-flow-assignments", { method: "GET" })
}

export async function getTelesalesFlowAssignmentById(
  id: string,
): Promise<TelesalesFlowAssignmentDetail> {
  return httpRequest(`/telesales-flow-assignments/${id}`, { method: "GET" })
}

export async function getAssignableChannels(): Promise<AssignmentFlowChannelOption[]> {
  return httpRequest(`/telesales-flow-assignments/available-channels`, { method: "GET" })
}

export async function resolveTelesalesFlowUsers(
  body: ResolveTelesalesFlowUsersPayload,
): Promise<AssignmentFlowUserDto[]> {
  return httpRequest(`/telesales-flow-assignments/resolve-users`, {
    method: "POST",
    body,
  })
}

export async function createTelesalesFlowAssignment(
  payload: CreateTelesalesFlowAssignmentPayload,
): Promise<TelesalesFlowAssignmentDetail> {
  return httpRequest("/telesales-flow-assignments", {
    method: "POST",
    body: payload,
  })
}

export async function updateTelesalesFlowAssignment(
  id: string,
  payload: UpdateTelesalesFlowAssignmentPayload,
): Promise<TelesalesFlowAssignmentDetail> {
  return httpRequest(`/telesales-flow-assignments/${id}`, {
    method: "PATCH",
    body: payload,
  })
}

export async function deleteTelesalesFlowAssignment(id: string) {
  return httpRequest(`/telesales-flow-assignments/${id}`, { method: "DELETE" })
}

export async function getLeadFlowUserMatrix(): Promise<FlowUserMatrixGroup[]> {
  return httpRequest(`/telesales-flow-assignments/lead/matrix`, { method: "GET" })
}

export async function updateFlowUserAssignment(
  flowId: string,
  userId: string,
  enabled: boolean,
  canReceiveTasks?: boolean,
) {
  return httpRequest(`/telesales-flow-assignments/${flowId}/users/${userId}`, {
    method: "PATCH",
    body: { enabled, ...(canReceiveTasks !== undefined && { canReceiveTasks }) },
  })
}

export async function getChannelsLookup(): Promise<ChannelLookupResponse[]> {
  return httpRequest(`/telesales-flow-assignments/channels-lookup`, { method: "GET" })
}
