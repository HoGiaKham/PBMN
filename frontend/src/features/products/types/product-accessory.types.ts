import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { Product } from "./product.types"

import type { ProductVariant } from "./product-variant.types"

export interface ProductAccessory extends IdentifiableEntity, TimestampedEntity {
  mainProductId: string
  mainVariantId?: string | null
  accessoryProductId: string
  accessoryVariantId?: string | null
  quantity: number
  displayOrder: number
  note?: string | null
  accessoryProduct?: Product | null
  accessoryVariant?: ProductVariant | null
  mainProduct?: Product | null
  mainVariant?: ProductVariant | null
}

export interface CreateProductAccessoryDto {
  accessoryProductId: string
  accessoryVariantId?: string
  quantity?: number
  displayOrder?: number
  note?: string
}

export interface UpdateProductAccessoryDto {
  quantity?: number
  displayOrder?: number
  note?: string
}

export interface ProductAccessoryItemDto {
  accessoryProductId: string
  accessoryVariantId?: string
  quantity?: number
  displayOrder?: number
  note?: string
}

export interface BulkUpsertProductAccessoriesDto {
  mainVariantId?: string
  accessories: ProductAccessoryItemDto[]
}
