import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { Product } from "./product.types"

export interface ProductAccessory extends IdentifiableEntity, TimestampedEntity {
  mainProductId: string
  accessoryProductId: string
  quantity: number
  displayOrder: number
  note?: string | null
  accessoryProduct?: Product | null
  mainProduct?: Product | null
}

export interface CreateProductAccessoryDto {
  accessoryProductId: string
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
  quantity?: number
  displayOrder?: number
  note?: string
}

export interface BulkUpsertProductAccessoriesDto {
  accessories: ProductAccessoryItemDto[]
}
