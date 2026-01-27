import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type {
  CreateEmployeeFlowCommissionDto,
  UpdateEmployeeFlowCommissionDto,
  GetEmployeeFlowCommissionDto,
} from "../dto"
import type { EmployeeFlowCommission } from "../types/employee-flow-commission.type"

/**
 * Gọi API danh sách employee flow commissions với phân trang
 */
export async function getEmployeeFlowCommissions(
  params: GetEmployeeFlowCommissionDto,
): Promise<PaginatedResult<EmployeeFlowCommission>> {
  const query = buildQueryParams<GetEmployeeFlowCommissionDto>(params)
  return httpRequest("/employee-flow-commissions", { method: "GET", query: query })
}

/**
 * Lấy chi tiết employee flow commission theo ID
 */
export async function getEmployeeFlowCommissionById(
  id: string,
): Promise<EmployeeFlowCommission> {
  return httpRequest(`/employee-flow-commissions/${id}`, { method: "GET" })
}

/**
 * Tạo employee flow commission mới
 */
export async function createEmployeeFlowCommission(
  data: CreateEmployeeFlowCommissionDto,
): Promise<EmployeeFlowCommission> {
  return httpRequest("/employee-flow-commissions", { method: "POST", body: data })
}

/**
 * Cập nhật employee flow commission
 */
export async function updateEmployeeFlowCommission(
  id: string,
  data: UpdateEmployeeFlowCommissionDto,
): Promise<EmployeeFlowCommission> {
  return httpRequest(`/employee-flow-commissions/${id}`, { method: "PUT", body: data })
}

/**
 * Xóa employee flow commission theo ID
 */
export async function deleteEmployeeFlowCommission(id: string): Promise<HttpResult> {
  return httpRequest(`/employee-flow-commissions/${id}`, { method: "DELETE" })
}
