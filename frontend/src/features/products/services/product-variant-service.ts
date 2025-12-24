import { httpRequest } from "@/lib/server"
import type {
  ProductVariant,
  ProductAttribute,
  CreateProductVariantsDto,
  UpdateProductVariantDto,
} from "../types/product-variant.types"

/**
 * Build product variants từ attributes
 */
export async function buildProductVariants(
  productId: string,
  dto: Omit<CreateProductVariantsDto, "productId">,
): Promise<ProductVariant[]> {
  return httpRequest(`/products/${productId}/variants/build`, {
    method: "POST",
    body: dto,
  })
}

/**
 * Lấy danh sách variants của product
 */
export async function getProductVariants(productId: string): Promise<ProductVariant[]> {
  return httpRequest(`/products/${productId}/variants`, {
    method: "GET",
  })
}

/**
 * Cập nhật variant
 */
export async function updateProductVariant(
  productId: string,
  variantId: string,
  dto: UpdateProductVariantDto,
): Promise<ProductVariant> {
  return httpRequest(`/products/${productId}/variants/${variantId}`, {
    method: "PUT",
    body: dto,
  })
}

/**
 * Xóa variant (soft delete)
 */
export async function deleteProductVariant(
  productId: string,
  variantId: string,
): Promise<void> {
  return httpRequest(`/products/${productId}/variants/${variantId}`, {
    method: "DELETE",
  })
}

