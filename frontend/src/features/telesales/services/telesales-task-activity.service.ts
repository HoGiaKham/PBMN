import { buildQueryParams, httpRequest } from "@/lib/server"
import { HttpResult } from "@/lib/shared/types"
import {
  TelesalesTaskActivity,
  CreateTelesalesTaskActivityDto,
  UpdateTelesalesTaskActivityDto,
} from "../types"

/**
 * Lấy tất cả activities
 */
export async function getTelesalesTaskActivities(): Promise<TelesalesTaskActivity[]> {
  return httpRequest("/telesales-task-activity", { method: "GET" })
}

/**
 * Lấy activity theo ID
 */
export async function getTelesalesTaskActivityById(
  id: string,
): Promise<TelesalesTaskActivity> {
  return httpRequest(`/telesales-task-activity/${id}`, { method: "GET" })
}

/**
 * Lấy activities theo fromStatusId
 */
export async function getTelesalesTaskActivitiesByFromStatusId(
  fromStatusId: string,
): Promise<TelesalesTaskActivity[]> {
  return httpRequest(`/telesales-task-activity/from-status/${fromStatusId}`, {
    method: "GET",
  })
}

/**
 * Tạo activity mới
 */
export async function createTelesalesTaskActivity(
  data: CreateTelesalesTaskActivityDto,
): Promise<TelesalesTaskActivity> {
  return httpRequest("/telesales-task-activity", { method: "POST", body: data })
}

/**
 * Cập nhật activity
 */
export async function updateTelesalesTaskActivity(
  id: string,
  data: UpdateTelesalesTaskActivityDto,
): Promise<TelesalesTaskActivity> {
  return httpRequest(`/telesales-task-activity/${id}`, {
    method: "PUT",
    body: data,
  })
}

/**
 * Xóa activity
 */
export async function deleteTelesalesTaskActivity(
  id: string,
): Promise<HttpResult> {
  return httpRequest(`/telesales-task-activity/${id}`, { method: "DELETE" })
}

/**
 * Bulk update activities - cập nhật nhiều activities cùng lúc
 */
export async function bulkUpdateTelesalesTaskActivities(
  activities: Array<{
    id: string
    fromStatusId?: string | null
    toStatusId?: string
    action?: string
    isActive?: boolean
    isInitial?: boolean
    metadata?: TelesalesTaskActivity["metadata"]
  }>,
): Promise<TelesalesTaskActivity[]> {
  return httpRequest("/telesales-task-activity/bulk", {
    method: "PUT",
    body: { activities },
  })
}

/**
 * Lấy danh sách trạng thái có thể chuyển đến (có cache phía backend)
 */
export async function getNextTelesalesTaskActivities(
  fromStatusId?: string | null,
): Promise<TelesalesTaskActivity[]> {
  const query =
    fromStatusId !== undefined
      ? buildQueryParams({
          fromStatusId: fromStatusId ?? "null",
        })
      : undefined

  return httpRequest("/telesales-task-activity/next-statuses", {
    method: "GET",
    query,
  })
}

