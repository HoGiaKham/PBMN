import { buildQueryParams, httpRequest } from "@/lib/server"
import type { PaginatedResult } from "@/lib/shared/types"
import type {
  CreateTelesalesTaskActionDto,
  GetTelesalesTaskActionDto,
  TelesalesTaskAction,
  UpdateTelesalesTaskActionDto,
} from "../types"

/**
 * Lấy danh sách actions với phân trang
 * GET /telesales-task-action?page=1&limit=20
 */
export async function getTelesalesTaskActions(
  params?: GetTelesalesTaskActionDto,
): Promise<PaginatedResult<TelesalesTaskAction>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales-task-action", { method: "GET", query })
}

/**
 * Tạo action mới
 * POST /telesales-task-action
 */
export async function createTelesalesTaskAction(
  payload: CreateTelesalesTaskActionDto,
): Promise<TelesalesTaskAction> {
  return httpRequest("/telesales-task-action", { method: "POST", body: payload })
}

/**
 * Cập nhật action
 * PUT /telesales-task-action/:id
 */
export async function updateTelesalesTaskAction(
  id: string,
  payload: UpdateTelesalesTaskActionDto,
): Promise<TelesalesTaskAction> {
  return httpRequest(`/telesales-task-action/${id}`, { method: "PUT", body: payload })
}

/**
 * Xóa action
 * DELETE /telesales-task-action/:id
 */
export async function deleteTelesalesTaskAction(id: string): Promise<void> {
  await httpRequest(`/telesales-task-action/${id}`, { method: "DELETE" })
}
