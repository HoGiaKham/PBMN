import { httpRequest } from "@/lib/server"
import {
  AssignmentFlowChannelOption,
  TelesaleFlowAssignment,
  TelesaleFlowAssignmentDetail,
  CreateTelesaleFlowAssignmentPayload,
  ResolveTelesaleFlowUsersPayload,
  UpdateTelesaleFlowAssignmentPayload,
  FlowUserSnapshot,
  FlowUserMatrixGroup,
} from "../types"

const BASE_URL = "/telesale-flow-assignments"

export async function getTelesaleFlowAssignments(): Promise<TelesaleFlowAssignment[]> {
  return httpRequest(BASE_URL, { method: "GET" })
}

export async function getTelesaleFlowAssignmentById(
  id: string,
): Promise<TelesaleFlowAssignmentDetail> {
  return httpRequest(`${BASE_URL}/${id}`, { method: "GET" })
}

export async function getAssignableChannels(): Promise<AssignmentFlowChannelOption[]> {
  return httpRequest(`${BASE_URL}/available-channels`, { method: "GET" })
}

export async function resolveTelesaleFlowUsers(
  body: ResolveTelesaleFlowUsersPayload,
): Promise<FlowUserSnapshot[]> {
  return httpRequest(`${BASE_URL}/resolve-users`, {
    method: "POST",
    body,
  })
}

export async function createTelesaleFlowAssignment(
  payload: CreateTelesaleFlowAssignmentPayload,
): Promise<TelesaleFlowAssignmentDetail> {
  return httpRequest(BASE_URL, {
    method: "POST",
    body: payload,
  })
}

export async function updateTelesaleFlowAssignment(
  id: string,
  payload: UpdateTelesaleFlowAssignmentPayload,
): Promise<TelesaleFlowAssignmentDetail> {
  return httpRequest(`${BASE_URL}/${id}`, {
    method: "PATCH",
    body: payload,
  })
}

export async function deleteTelesaleFlowAssignment(id: string) {
  return httpRequest(`${BASE_URL}/${id}`, { method: "DELETE" })
}

export async function getLeadFlowUserMatrix(): Promise<FlowUserMatrixGroup[]> {
  return httpRequest(`${BASE_URL}/lead/matrix`, { method: "GET" })
}

export async function updateFlowUserAssignment(
  flowId: string,
  userId: string,
  enabled: boolean,
) {
  return httpRequest(`${BASE_URL}/${flowId}/users/${userId}`, {
    method: "PATCH",
    body: { enabled },
  })
}

