import { buildQueryParams, httpRequest } from "@/lib/server"
import { PaginatedResult } from "@/lib/shared/types"
import { TelesalesTask, SearchTelesalesTaskDto } from "../types"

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
 * Lấy danh sách status có thể chuyển đến từ status hiện tại
 */
export async function getAvailableStatuses(statusId: string): Promise<any[]> {
  return httpRequest(`/telesales/status/${statusId}/available`, { method: "GET" })
}

