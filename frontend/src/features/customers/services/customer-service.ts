import { httpRequest, buildQueryParams } from "@/lib/server"
import type { Customer, CreateCustomerDto, UpdateCustomerDto } from "../types/customer.types"
import type { PaginatedResult } from "@/lib/shared/types"

export interface GetAllCustomersParams {
  source?: string
  type?: string
  status?: string
  search?: string
  hasMultiplePhones?: boolean
  page?: number
  limit?: number
}

/**
 * Lấy tất cả khách hàng
 */
export async function getAllCustomers(
  params?: GetAllCustomersParams,
): Promise<PaginatedResult<Customer>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/customers", { method: "GET", query })
}

/**
 * Lấy khách hàng theo ID
 */
export async function getCustomerById(id: string): Promise<Customer> {
  return httpRequest(`/customers/${id}`, { method: "GET" })
}

/**
 * Tạo khách hàng mới
 */
export async function createCustomer(dto: CreateCustomerDto): Promise<Customer> {
  return httpRequest("/customers", { method: "POST", body: dto })
}

/**
 * Cập nhật khách hàng
 */
export async function updateCustomer(id: string, dto: UpdateCustomerDto): Promise<Customer> {
  return httpRequest(`/customers/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa khách hàng
 */
export async function deleteCustomer(id: string): Promise<void> {
  return httpRequest(`/customers/${id}`, { method: "DELETE" })
}

/**
 * Lookup customers theo số điện thoại
 * Tìm kiếm các customer có số điện thoại gần giống
 */
export interface LookupCustomerParams {
  phone: string
}

export async function lookupCustomer(params: LookupCustomerParams): Promise<Customer[]> {
  return httpRequest("/customers/lookup", {
    method: "POST",
    body: params,
  })
}
