import { httpRequest } from "@/lib/server"
import { Workflow } from "../types"
import { HttpResult } from "@/lib/shared/types"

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
export async function getWorkflow(id: number): Promise<Workflow> {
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
  return await httpRequest("/workflows", {
    method: "POST",
    body: JSON.stringify(payload),
  })
}

/**
 * Xoá workflow
 */
export async function deleteWorkflow(id: number): Promise<{ success: boolean }> {
  return await httpRequest(`/workflows/${id}`, {
    method: "DELETE",
  })
}

/**
 * Chạy workflow
 */
export async function runWorkflow(workflows: number[]): Promise<HttpResult> {
  return await httpRequest(`/workflows/run`, { method: "POST", body: { workflows } })
}
