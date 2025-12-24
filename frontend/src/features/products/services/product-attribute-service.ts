import { httpRequest } from "@/lib/server"
import type {
  ProductAttribute,
  CreateProductAttributeDto,
  UpdateProductAttributeDto,
} from "../types/product-variant.types"

/**
 * Lấy danh sách attributes của product
 */
export async function getProductAttributes(productId: string): Promise<ProductAttribute[]> {
  return httpRequest(`/products/${productId}/attributes`, {
    method: "GET",
  })
}

/**
 * Tạo attribute mới
 */
export async function createProductAttribute(
  dto: CreateProductAttributeDto,
): Promise<ProductAttribute> {
  return httpRequest(`/products/${dto.productId}/attributes`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Cập nhật attribute
 */
export async function updateProductAttribute(
  productId: string,
  attributeId: string,
  dto: UpdateProductAttributeDto,
): Promise<ProductAttribute> {
  return httpRequest(`/products/${productId}/attributes/${attributeId}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa attribute (soft delete)
 */
export async function deleteProductAttribute(
  productId: string,
  attributeId: string,
): Promise<void> {
  return httpRequest(`/products/${productId}/attributes/${attributeId}`, {
    method: "DELETE",
  })
}

