import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"

export interface ProductAttributeValue extends IdentifiableEntity {
  attributeId: string
  value: string
  sortOrder: number
  version: number
  isArchived: boolean
}

export interface ProductAttribute extends IdentifiableEntity, TimestampedEntity {
  productId: string
  code: string
  name: string
  sortOrder: number
  version: number
  isArchived: boolean
  values?: ProductAttributeValue[]
}

export interface ProductVariantOption {
  variantId: string
  attributeId: string
  attributeValueId: string
}

export interface ProductVariant extends IdentifiableEntity, TimestampedEntity {
  productId: string
  sku: string | null
  code: string | null
  name: string | null
  price: number
  taxName?: string
  taxPercent?: number | null
  unit?: string | null
  weight?: number | null
  length?: number | null
  width?: number | null
  height?: number | null
  stock: number
  isActive: boolean
  isArchived: boolean
  version: number
  attributeValueIds: string[]
  attributeValueHash: string
  options?: ProductVariantOption[]
}

export interface CreateProductVariantsDto {
  productId: string
  attributes: Array<{
    code: string
    name: string
    sortOrder?: number
    values: Array<{
      value: string
      sortOrder?: number
    }>
  }>
  code?: string | null
  name?: string | null
  price: number
  stock?: number
  isActive?: boolean
  taxName?: string
  taxPercent?: number | null
  sku?: string | null
  unit?: string | null
  weight?: number | null
}

export interface CreateProductAttributeDto {
  productId: string
  code: string
  name: string
  sortOrder?: number
  values: Array<{
    value: string
    sortOrder?: number
  }>
}

export interface UpdateProductAttributeDto {
  code?: string
  name?: string
  sortOrder?: number
  values?: Array<{
    id?: string
    value: string
    sortOrder?: number
  }>
}

export interface UpdateProductVariantDto {
  code?: string | null
  name?: string | null
  price?: number
  stock?: number
  isActive?: boolean
  taxName?: string
  taxPercent?: number | null
  sku?: string | null
  unit?: string | null
  weight?: number | null
}

