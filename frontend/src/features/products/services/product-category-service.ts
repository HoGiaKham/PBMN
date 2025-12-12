import { httpRequest, buildQueryParams } from "@/lib/server"
import type {
  ProductCategory,
  CreateProductCategoryDto,
  UpdateProductCategoryDto,
} from "../types/product-category.types"
import type { PaginatedResult } from "@/lib/shared/types"

export interface GetAllProductCategoriesParams {
  search?: string
  page?: number
  limit?: number
}

/**
 * Lấy tất cả danh mục sản phẩm
 */
export async function getAllProductCategories(
  params?: GetAllProductCategoriesParams,
): Promise<PaginatedResult<ProductCategory>> {
  const query = params ? buildQueryParams(params) : undefined
  return httpRequest("/products/categories/all", { method: "GET", query })
}

/**
 * Lấy danh mục sản phẩm theo ID
 */
export async function getProductCategoryById(id: string): Promise<ProductCategory> {
  return httpRequest(`/products/categories/${id}`, { method: "GET" })
}

/**
 * Tạo danh mục sản phẩm mới
 */
export async function createProductCategory(
  dto: CreateProductCategoryDto,
): Promise<ProductCategory> {
  return httpRequest("/products/categories", { method: "POST", body: dto })
}

/**
 * Cập nhật danh mục sản phẩm
 */
export async function updateProductCategory(
  id: string,
  dto: UpdateProductCategoryDto,
): Promise<ProductCategory> {
  return httpRequest(`/products/categories/${id}`, { method: "PUT", body: dto })
}

/**
 * Xóa danh mục sản phẩm
 */
export async function deleteProductCategory(id: string): Promise<void> {
  return httpRequest(`/products/categories/${id}`, { method: "DELETE" })
}
