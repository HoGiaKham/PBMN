import { httpRequest } from "@/lib/server"
import type {
  ProductAccessory,
  CreateProductAccessoryDto,
  UpdateProductAccessoryDto,
  BulkUpsertProductAccessoriesDto,
} from "../types/product-accessory.types"

/**
 * Lấy danh sách sản phẩm đi kèm của một sản phẩm chính
 */
export async function getProductAccessories(
  productId: string,
  variantId?: string,
): Promise<ProductAccessory[]> {
  const url = variantId
    ? `/products/${productId}/accessories?variantId=${variantId}`
    : `/products/${productId}/accessories`
  return httpRequest(url, { method: "GET" })
}

/**
 * Tạo sản phẩm đi kèm mới
 */
export async function createProductAccessory(
  productId: string,
  dto: CreateProductAccessoryDto,
): Promise<ProductAccessory> {
  return httpRequest(`/products/${productId}/accessories`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật sản phẩm đi kèm
 */
export async function updateProductAccessory(
  productId: string,
  accessoryId: string,
  dto: UpdateProductAccessoryDto,
): Promise<ProductAccessory> {
  return httpRequest(`/products/${productId}/accessories/${accessoryId}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa sản phẩm đi kèm
 */
export async function deleteProductAccessory(
  productId: string,
  accessoryId: string,
): Promise<void> {
  return httpRequest(`/products/${productId}/accessories/${accessoryId}`, {
    method: "DELETE",
  })
}

/**
 * Bulk upsert sản phẩm đi kèm
 * Xóa tất cả sản phẩm đi kèm hiện tại và tạo mới danh sách
 */
export async function bulkUpsertProductAccessories(
  productId: string,
  dto: BulkUpsertProductAccessoriesDto,
): Promise<ProductAccessory[]> {
  return httpRequest(`/products/${productId}/accessories/bulk-upsert`, {
    method: "POST",
    body: dto,
  })
}
