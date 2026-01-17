import { httpRequest, buildQueryParams } from "@/lib/server"
import type { Product, CreateProductDto, UpdateProductDto } from "../types/product.types"
import type { PaginatedQuery, PaginatedResult } from "@/lib/shared/types"

export interface GetAllProductsParams extends PaginatedQuery {
  categoryId?: string
  search?: string
  taxName?: string
  unit?: string
  isActive?: boolean
  outOfStock?: boolean
  fromDate?: string
  toDate?: string
}

/**
 * Lấy tất cả sản phẩm
 */
export async function getAllProducts(
  params?: GetAllProductsParams,
): Promise<PaginatedResult<Product>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/products", { method: "GET", query })
}

/**
 * Lấy sản phẩm theo ID
 */
export async function getProductById(id: string): Promise<Product> {
  return httpRequest(`/products/${id}`, { method: "GET" })
}

/**
 * Tạo sản phẩm mới
 */
export async function createProduct(dto: CreateProductDto): Promise<Product> {
  return httpRequest("/products", { method: "POST", body: dto })
}

/**
 * Cập nhật sản phẩm
 */
export async function updateProduct(id: string, dto: UpdateProductDto): Promise<Product> {
  return httpRequest(`/products/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa sản phẩm
 */
export async function deleteProduct(id: string): Promise<void> {
  return httpRequest(`/products/${id}`, { method: "DELETE" })
}