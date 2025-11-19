import { buildQueryParams, httpRequest } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import {
  TelesalesTask,
  SearchTelesalesTaskDto,
  TelesalesTaskActivity,
  TelesalesUserSettings,
} from "../types"

/**
 * Search tasks với các filter
 */
export async function searchTelesalesTasks(
  params?: SearchTelesalesTaskDto,
): Promise<PaginatedResult<TelesalesTask>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales", { method: "GET", query })
}

/**
 * Lấy task theo ID
 */
export async function getTelesalesTaskById(id: string): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${id}`, { method: "GET" })
}

/**
 * Lấy settings cho user hiện tại (có cache)
 */
export async function getTelesalesUserSettings(): Promise<TelesalesUserSettings> {
  return httpRequest("/telesales/settings", { method: "GET" })
}

/**
 * Cập nhật thông tin task (ví dụ đổi người phụ trách)
 */
export async function updateTelesalesTask(
  id: string,
  payload: Partial<Pick<TelesalesTask, "assignedUserId" | "statusId" | "metadata">>,
): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${id}`, {
    method: "PUT",
    body: payload,
  })
}

/**
 * Cập nhật trạng thái của task theo workflow activity
 */
export async function updateTaskStatus(
  id: string,
  payload: { activityId: string; description?: string },
): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${id}/status`, {
    method: "PUT",
    body: payload,
  })
}

/**
 * Thêm ghi chú mới cho task
 */
export async function addTelesalesTaskNote(
  id: string,
  content: string,
): Promise<TelesalesTask> {
  return httpRequest(`/telesales/${id}/note`, {
    method: "PUT",
    body: { content },
  })
}

