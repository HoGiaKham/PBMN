import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type {
  CreateTelesalesTaskActivityDto,
  TelesalesTaskActivity,
  UpdateTelesalesTaskActivityDto,
  GetTelesalesTaskActivityDto,
} from "../types"

/**
 * Lấy tất cả activities
 * GET /telesales-task-activity
 */
export async function getTelesalesTaskActivities(
  params?: GetTelesalesTaskActivityDto,
): Promise<PaginatedResult<TelesalesTaskActivity>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales-task-activity", { method: "GET", query })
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
export async function deleteTelesalesTaskActivity(id: string): Promise<HttpResult> {
  return httpRequest(`/telesales-task-activity/${id}`, { method: "DELETE" })
}

/**
 * Cập nhật activity
 * PUT /telesales-task-activity/:id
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
