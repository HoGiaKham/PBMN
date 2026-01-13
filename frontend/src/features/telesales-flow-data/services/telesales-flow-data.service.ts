import { httpRequest, buildQueryParams } from "@/lib/server"
import type {
  TelesalesFlowData,
  CreateTelesalesFlowDataDto,
  UpdateTelesalesFlowDataDto,
  GetTelesalesFlowDataParams,
  ApproveStatus,
} from "../types/telesales-flow-data.types"
import type { PaginatedResult } from "@/lib/shared/types"

/**
 * Lấy danh sách TelesalesFlowData của user hiện tại
 */
export async function getAllTelesalesFlowData(
  params?: GetTelesalesFlowDataParams,
): Promise<PaginatedResult<TelesalesFlowData>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales-flow-data", { method: "GET", query })
}

/**
 * Lấy tất cả TelesalesFlowData (không filter theo userId) - dùng cho admin
 */
export async function getAllTelesalesFlowDataAdmin(
  params?: GetTelesalesFlowDataParams,
): Promise<PaginatedResult<TelesalesFlowData>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/telesales-flow-data/all", { method: "GET", query })
}

/**
 * Lấy TelesalesFlowData theo ID
 */
export async function getTelesalesFlowDataById(id: string): Promise<TelesalesFlowData> {
  return httpRequest(`/telesales-flow-data/${id}`, { method: "GET" })
}

/**
 * Tạo TelesalesFlowData mới
 */
export async function createTelesalesFlowData(
  dto: CreateTelesalesFlowDataDto,
): Promise<TelesalesFlowData> {
  return httpRequest("/telesales-flow-data", { method: "POST", body: dto })
}

/**
 * Cập nhật TelesalesFlowData
 */
export async function updateTelesalesFlowData(
  id: string,
  dto: UpdateTelesalesFlowDataDto,
): Promise<TelesalesFlowData> {
  return httpRequest(`/telesales-flow-data/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa TelesalesFlowData
 */
export async function deleteTelesalesFlowData(id: string): Promise<void> {
  return httpRequest(`/telesales-flow-data/${id}`, { method: "DELETE" })
}

/**
 * Cập nhật trạng thái phê duyệt TelesalesFlowData
 */
export async function updateApproveStatusTelesalesFlowData(
  id: string,
  approveStatus: ApproveStatus,
  flowId?: string,
): Promise<TelesalesFlowData> {
  return httpRequest(`/telesales-flow-data/${id}/approve-status`, {
    method: "PUT",
    body: { approveStatus, flowId },
  })
}
