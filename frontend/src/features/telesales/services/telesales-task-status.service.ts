import { buildQueryParams, httpRequest } from "@/lib/server"
import { HttpResult, PaginatedResult } from "@/lib/shared/types"
import {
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

