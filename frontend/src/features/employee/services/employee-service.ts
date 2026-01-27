import { buildQueryParams, httpRequest } from "@/lib/server"
import type { HttpResult, PaginatedResult } from "@/lib/shared/types"
import type { CreateEmployeeDto, UpdateEmployeeDto, GetEmployeeDto } from "../dto"
import type { Employee } from "../types"

/**
 * Gọi API danh sách employees với phân trang
 */
export async function getEmployees(params: GetEmployeeDto): Promise<PaginatedResult<Employee>> {
  const query = buildQueryParams<GetEmployeeDto>(params)
  return httpRequest("/employees", { method: "GET", query: query })
}

/**
 * Lấy chi tiết employee theo ID
 */
export async function getEmployeeById(id: string): Promise<Employee> {
  return httpRequest(`/employees/${id}`, { method: "GET" })
}

/**
 * Tạo employee mới
 */
export async function createEmployee(data: CreateEmployeeDto): Promise<Employee> {
  return httpRequest("/employees", { method: "POST", body: data })
}

/**
 * Cập nhật employee
 */
export async function updateEmployee(id: string, data: UpdateEmployeeDto): Promise<Employee> {
  return httpRequest(`/employees/${id}`, { method: "PUT", body: data })
}

/**
 * Xóa employee theo ID
 */
export async function deleteEmployee(id: string): Promise<HttpResult> {
  return httpRequest(`/employees/${id}`, { method: "DELETE" })
}
