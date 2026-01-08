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
  ManagedChannelDto,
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

export async function getMyManagedChannels(): Promise<ManagedChannelDto[]> {
  return httpRequest(`${BASE_URL}/my-managed-channels`, { method: "GET" })
}

export async function transferFlowOwner(flowId: string, newOwnerId: string): Promise<any> {
  return httpRequest(`${BASE_URL}/${flowId}/transfer-owner`, {
    method: "POST",
    body: { newOwnerId }
  })
}

export async function updateChannelFlowAssignment(channelId: string, flowId: string | null): Promise<any> {
  return httpRequest(`${BASE_URL}/channels/${channelId}/flow`, {
    method: "PATCH",
    body: { flowId: flowId },
  })
}

export async function getChannelConnectedUsers(channelId: string): Promise<any[]> {
  return httpRequest(`/channels/${channelId}/connected-users`, { 
    method: "GET" 
  })
}

export async function transferChannelOwner(channelId: string, newOwnerId: string): Promise<any> {
  return httpRequest(`/channels/${channelId}/transfer-owner`, {
    method: "POST",
    body: { newOwnerId }
  })
}

export async function updateChannelApproval(channelId: string, status: string): Promise<any> {
  return httpRequest(`${BASE_URL}/channels/${channelId}/approval`, {
    method: "PATCH",
    body: { status },
  })
}
