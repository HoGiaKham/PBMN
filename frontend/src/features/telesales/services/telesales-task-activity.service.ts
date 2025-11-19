import { httpRequest } from "@/lib/server"
import { HttpResult } from "@/lib/shared/types"
import {
  CreateTelesalesTaskActivityDto,
  TelesalesTaskActivity
} from "../types"

/**
 * Lấy tất cả activities
 * GET /telesales-task-activity
 */
export async function getTelesalesTaskActivities(): Promise<TelesalesTaskActivity[]> {
  return httpRequest("/telesales-task-activity", { method: "GET" })
}

/**
 * Tạo activity mới
 * POST /telesales-task-activity
 */
export async function createTelesalesTaskActivity(
  data: CreateTelesalesTaskActivityDto,
): Promise<TelesalesTaskActivity> {
  return httpRequest("/telesales-task-activity", { method: "POST", body: data })
}

/**
 * Xóa activity
 * DELETE /telesales-task-activity/:id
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


