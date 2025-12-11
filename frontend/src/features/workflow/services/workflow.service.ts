import { buildQueryParams, httpRequest } from "@/lib/server"
import type { Workflow } from "../types"
import type { HttpResult } from "@/lib/shared/types"
import type { SchedulerJobInfo } from "../types/scheduler-job-info.type"

/**
 * Lấy toàn bộ schedulers đang chạy
 */
export async function getSchedulers(): Promise<SchedulerJobInfo[]> {
  return await httpRequest("/workflows/schedulers", {
    method: "GET",
  })
}

/**
 * Xóa scheduler theo repeatJobKey
 */
export async function removeSchedulers(repeatJobKey: string): Promise<HttpResult> {
  const query = buildQueryParams({ repeatJobKey })
  return await httpRequest("/workflows/schedulers", { method: "DELETE", query })
}

/**
 * Lấy toàn bộ workflows
 */
export async function getWorkflows(): Promise<Workflow[]> {
  return await httpRequest("/workflows", {
    method: "GET",
  })
}

/**
 * Lấy 1 workflow theo id
 */
export async function getWorkflow(id: string): Promise<Workflow> {
  return await httpRequest(`/workflows/${id}`, {
    method: "GET",
  })
}

/**
 * Tạo mới hoặc cập nhật workflow
 * - Nếu có id trong body → update
 * - Nếu không có id → create
 */
export async function createOrUpdateWorkflow(payload: Partial<Workflow>): Promise<Workflow> {
  return await httpRequest("/workflows", { method: "POST", body: payload })
}

/**
 * Xoá workflow
 */
export async function deleteWorkflow(id: string): Promise<{ success: boolean }> {
  return await httpRequest(`/workflows/${id}`, {
    method: "DELETE",
  })
}

/**
 * Chạy workflow
 */
export async function runWorkflow(workflows: string[]): Promise<HttpResult> {
  return await httpRequest(`/workflows/run`, { method: "POST", body: { workflows } })
}
