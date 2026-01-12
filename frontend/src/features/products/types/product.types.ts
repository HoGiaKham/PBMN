import type { IdentifiableEntity, TimestampedEntity } from "@/lib/shared/types"
import type { ProductCategory } from "./product-category.types"

export interface Product extends IdentifiableEntity, TimestampedEntity {
  code?: string
  name: string
  quantity: number
  price: number
  taxName?: string
  taxPercent?: number | null
  categoryId?: string | null
  isActive: boolean
  unit?: string | null
  /**
   * Khối lượng sản phẩm (gram)
   */
  weight?: number | null
  /**
   * Chiều dài sản phẩm (cm)
   */
  length?: number | null
  /**
   * Chiều rộng sản phẩm (cm)
   */
  width?: number | null
  /**
   * Chiều cao sản phẩm (cm)
   */
  height?: number | null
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
  /**
   * Khối lượng sản phẩm (gram)
   */
  weight?: number
  /**
   * Chiều dài sản phẩm (cm)
   */
  length?: number
  /**
   * Chiều rộng sản phẩm (cm)
   */
  width?: number
  /**
   * Chiều cao sản phẩm (cm)
   */
  height?: number
  importMetadata?: Record<string, any>
}

export type UpdateProductDto = Partial<CreateProductDto>
