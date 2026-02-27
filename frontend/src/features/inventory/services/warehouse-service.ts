import { httpRequest, buildQueryParams } from "@/lib/server"
import type { Warehouse, CreateWarehouseDto, UpdateWarehouseDto } from "../types/warehouse.types"
import type { PaginatedQuery, PaginatedResult } from "@/lib/shared/types"

export interface GetAllWarehousesParams extends PaginatedQuery {
  search?: string
  status?: string
}

/**
 * Lấy tất cả kho hàng (có phân trang & filter)
 */
export async function getAllWarehouses(
  params?: GetAllWarehousesParams,
): Promise<PaginatedResult<Warehouse>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/warehouses", { method: "GET", query })
}

/**
 * Lấy kho hàng theo ID
 */
export async function getWarehouseById(id: string): Promise<Warehouse> {
  return httpRequest(`/warehouses/${id}`, { method: "GET" })
}

/**
 * Tạo kho hàng mới
 */
export async function createWarehouse(dto: CreateWarehouseDto): Promise<Warehouse> {
  return httpRequest("/warehouses", { method: "POST", body: dto })
}

/**
 * Cập nhật kho hàng
 */
export async function updateWarehouse(id: string, dto: UpdateWarehouseDto): Promise<Warehouse> {
  // Lưu ý: Dùng PUT theo đúng mẫu ProductService bạn gửi
  return httpRequest(`/warehouses/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa kho hàng
 */
export async function deleteWarehouse(id: string): Promise<void> {
  return httpRequest(`/warehouses/${id}`, { method: "DELETE" })
}