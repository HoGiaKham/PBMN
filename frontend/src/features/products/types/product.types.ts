import { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import { ProductCategory } from "./product-category.types"

export interface Product extends IdentifiableEntity, TimestampedEntity {
  name: string
  quantity: number
  price: number
  taxName?: string
  categoryId?: string | null
  isActive: boolean
  unit?: string | null
  importMetadata?: Record<string, any> | null
  category?: ProductCategory | null
}

export interface CreateProductDto {
  name: string
  quantity?: number
  price: number
  taxName?: string
  categoryId?: string
  isActive?: boolean
  unit?: string
  importMetadata?: Record<string, any>
}

export type UpdateProductDto = Partial<CreateProductDto>

