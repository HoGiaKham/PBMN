import { buildQueryParams, httpRequest } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import {
  TelesalesTask,
  SearchTelesalesTaskDto,
  TelesalesTaskActivity,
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
 * Lấy danh sách trạng thái kế tiếp thông qua activity service (có cache)
 */
export async function getNextTaskActivities(
  fromStatusId?: string | null,
): Promise<TelesalesTaskActivity[]> {
  const query = buildQueryParams({
    fromStatusId: fromStatusId ?? "null",
  })
  return httpRequest("/telesales-task-activity/next-statuses", {
    method: "GET",
    query,
  })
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
 * Cập nhật trạng thái task theo workflow
 */
export async function updateTelesalesTaskStatus(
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

