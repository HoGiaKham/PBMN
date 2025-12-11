import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type {
  TelesalesTaskStatus,
  CreateTelesalesTaskStatusDto,
  UpdateTelesalesTaskStatusDto,
  GetTelesalesTaskStatusDto,
} from "../types"

/**
 * Lấy danh sách status với phân trang
 */
export async function getTelesalesTaskStatuses(
  params?: GetTelesalesTaskStatusDto,
): Promise<PaginatedResult<TelesalesTaskStatus>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales-task-status", { method: "GET", query })
}

/**
 * Lấy status theo ID
 */
export async function getTelesalesTaskStatusById(id: string): Promise<TelesalesTaskStatus> {
  return httpRequest(`/telesales-task-status/${id}`, { method: "GET" })
}

/**
 * Lấy status theo code
 */
export async function getTelesalesTaskStatusByCode(code: string): Promise<TelesalesTaskStatus> {
  return httpRequest(`/telesales-task-status/code/${code}`, { method: "GET" })
}

/**
 * Tạo status mới
 */
export async function createTelesalesTaskStatus(
  data: CreateTelesalesTaskStatusDto,
): Promise<TelesalesTaskStatus> {
  return httpRequest("/telesales-task-status", { method: "POST", body: data })
}

/**
 * Cập nhật status
 * PUT /telesales-task-status/:id
 */
export async function updateTelesalesTaskStatus(
  id: string,
  data: UpdateTelesalesTaskStatusDto,
): Promise<TelesalesTaskStatus> {
  return httpRequest(`/telesales-task-status/${id}`, { method: "PUT", body: data })
}

/**
 * Xóa status
 */
export async function deleteTelesalesTaskStatus(id: string): Promise<HttpResult> {
  return httpRequest(`/telesales-task-status/${id}`, { method: "DELETE" })
}

/**
 * Lấy tất cả status (không phân trang) - dùng cho dropdown
 */
export async function getAllTelesalesTaskStatuses(
  isActive?: boolean,
): Promise<TelesalesTaskStatus[]> {
  const query = isActive !== undefined ? buildQueryParams({ isActive }) : undefined
  return httpRequest("/telesales-task-status/all", { method: "GET", query })
}
