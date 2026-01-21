import type {
  ProductAccessory,
  ProductAccessoryItemDto,
} from "@/features/products/types/product-accessory.types"
import type { ProductVariant } from "@/features/products/types/product-variant.types"

export interface AccessoryRow {
  id?: string // accessoryId nếu là accessory hiện có
  tempId: string // ID tạm cho row mới
  accessoryProductId: string | null
  accessoryVariantId: string | null
  quantity: number
  displayOrder: number
  note?: string
  isSaving?: boolean
}

export interface VariantSection {
  variantId: string | null // null = sản phẩm chính
  variantName: string
  rows: AccessoryRow[]
  isSaving: boolean
}

export interface AccessoriesMap {
  [key: string | "main"]: ProductAccessory[]
}
