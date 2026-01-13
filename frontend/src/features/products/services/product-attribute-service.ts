import { httpRequest } from "@/lib/server"
import type { HttpResult } from "@/lib/shared/types"
import type { UpsertProductAttributeDto } from "../dto/upsert-product-attribute.dto"
import type { ProductAttribute } from "../types/product-variant.types"

/**
 * Lấy danh sách attributes của product
 */
export async function getProductAttributes(productId: string): Promise<ProductAttribute[]> {
  return httpRequest(`/products/${productId}/attributes`, {
    method: "GET",
  })
}

/**
 * Tạo attribute mới (batch)
 */
export async function upsertProductAttributes(
  dto: UpsertProductAttributeDto,
): Promise<HttpResult<ProductAttribute[]>> {
  return httpRequest(`/products/${dto.productId}/attributes`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Upsert single attribute (create or update)
 */
export async function upsertSingleAttribute(
  productId: string,
  attributeId: string | undefined,
  dto: {
    code: string
    name: string
    sortOrder?: number
    values: Array<{ id?: string; value: string; sortOrder?: number }>
  },
): Promise<HttpResult<ProductAttribute>> {
  if (attributeId) {
    return httpRequest(`/products/${productId}/attributes/${attributeId}`, {
      method: "PUT",
      body: dto,
    })
  } else {
    return httpRequest(`/products/${productId}/attributes/new`, {
      method: "POST",
      body: dto,
    })
  }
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

/**
 * Xóa attribute value (soft delete)
 */
export async function deleteAttributeValue(
  productId: string,
  attributeId: string,
  valueId: string,
): Promise<void> {
  return httpRequest(`/products/${productId}/attributes/${attributeId}/values/${valueId}`, {
    method: "DELETE",
  })
}
