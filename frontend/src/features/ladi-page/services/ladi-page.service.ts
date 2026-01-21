import { httpRequest, buildQueryParams } from "@/lib/server"
import type {
  LadiPage,
  CreateLadiPageDto,
  UpdateLadiPageDto,
  GetLadiPagesParams,
} from "../types/ladi-page.types"
import type { PaginatedResult } from "@/lib/shared/types"

/**
 * Lấy danh sách LadiPages của user hiện tại
 */
export async function getAllLadiPages(
  params?: GetLadiPagesParams,
): Promise<PaginatedResult<LadiPage>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/ladi-pages", { method: "GET", query })
}

/**
 * Lấy tất cả LadiPages (không filter theo userId) - dùng cho admin
 */
export async function getAllLadiPagesAdmin(
  params?: GetLadiPagesParams,
): Promise<PaginatedResult<LadiPage>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/ladi-pages/all", { method: "GET", query })
}

/**
 * Lấy LadiPage theo ID
 */
export async function getLadiPageById(id: string): Promise<LadiPage> {
  return httpRequest(`/ladi-pages/${id}`, { method: "GET" })
}

/**
 * Tạo LadiPage mới
 */
export async function createLadiPage(dto: CreateLadiPageDto): Promise<LadiPage> {
  return httpRequest("/ladi-pages", { method: "POST", body: dto })
}

/**
 * Cập nhật LadiPage
 */
export async function updateLadiPage(id: string, dto: UpdateLadiPageDto): Promise<LadiPage> {
  return httpRequest(`/ladi-pages/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa LadiPage
 */
export async function deleteLadiPage(id: string): Promise<void> {
  return httpRequest(`/ladi-pages/${id}`, { method: "DELETE" })
}

/**
 * Gửi yêu cầu duyệt LadiPage (cập nhật needApprove = true)
 */
export async function requestApprovalLadiPage(id: string): Promise<LadiPage> {
  return httpRequest(`/ladi-pages/${id}/request-approval`, { method: "POST" })
}

/**
 * Phê duyệt LadiPage (chuyển approved sang true)
 */
export async function approveLadiPage(id: string, flowId: string): Promise<LadiPage> {
  return httpRequest(`/ladi-pages/${id}/approve`, { method: "POST", body: { flowId } })
}
