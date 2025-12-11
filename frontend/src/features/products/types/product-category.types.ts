import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface ProductCategory extends IdentifiableEntity, TimestampedEntity {
  name: string
  description?: string
}

export interface CreateProductCategoryDto {
  name: string
  description?: string
}

export type UpdateProductCategoryDto = Partial<CreateProductCategoryDto>
