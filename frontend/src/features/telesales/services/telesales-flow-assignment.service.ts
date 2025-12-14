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

const BASE_URL = "/telesales-flow-assignments"

export async function getTelesalesFlowAssignments(): Promise<TelesalesFlowAssignment[]> {
  return httpRequest(BASE_URL, { method: "GET" })
}

export async function getTelesalesFlowAssignmentById(
  id: string,
): Promise<TelesalesFlowAssignmentDetail> {
  return httpRequest(`${BASE_URL}/${id}`, { method: "GET" })
}

export async function getAssignableChannels(): Promise<AssignmentFlowChannelOption[]> {
  return httpRequest(`${BASE_URL}/available-channels`, { method: "GET" })
}

export async function resolveTelesalesFlowUsers(
  body: ResolveTelesalesFlowUsersPayload,
): Promise<AssignmentFlowUserDto[]> {
  return httpRequest(`${BASE_URL}/resolve-users`, {
    method: "POST",
    body,
  })
}

export async function createTelesalesFlowAssignment(
  payload: CreateTelesalesFlowAssignmentPayload,
): Promise<TelesalesFlowAssignmentDetail> {
  return httpRequest(BASE_URL, {
    method: "POST",
    body: payload,
  })
}

export async function updateTelesalesFlowAssignment(
  id: string,
  payload: UpdateTelesalesFlowAssignmentPayload,
): Promise<TelesalesFlowAssignmentDetail> {
  return httpRequest(`${BASE_URL}/${id}`, {
    method: "PATCH",
    body: payload,
  })
}

export async function deleteTelesalesFlowAssignment(id: string) {
  return httpRequest(`${BASE_URL}/${id}`, { method: "DELETE" })
}

export async function getLeadFlowUserMatrix(): Promise<FlowUserMatrixGroup[]> {
  return httpRequest(`${BASE_URL}/lead/matrix`, { method: "GET" })
}

export async function updateFlowUserAssignment(
  flowId: string,
  userId: string,
  enabled: boolean,
  canReceiveTasks?: boolean,
) {
  return httpRequest(`${BASE_URL}/${flowId}/users/${userId}`, {
    method: "PATCH",
    body: { enabled, ...(canReceiveTasks !== undefined && { canReceiveTasks }) },
  })
}

export async function getChannelsLookup(): Promise<ChannelLookupResponse[]> {
  return httpRequest(`${BASE_URL}/channels-lookup`, { method: "GET" })
}
