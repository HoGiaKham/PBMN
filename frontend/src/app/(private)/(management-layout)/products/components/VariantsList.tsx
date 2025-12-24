"use client"

import React, { memo } from "react"
import type { ProductVariant, UpdateProductVariantDto } from "@/features/products/types/product-variant.types"
import VariantItem from "./VariantItem"

interface VariantsListProps {
  variants: ProductVariant[]
  isLoading: boolean
  editingVariantId: string | null
  isUpdating: boolean
  onEdit: (variantId: string) => void
  onCancelEdit: () => void
  onUpdate: (variant: ProductVariant, updates: UpdateProductVariantDto) => void
  onDelete: (variant: ProductVariant) => void
}

const VariantsList = memo(function VariantsList({
  variants,
  isLoading,
  editingVariantId,
  isUpdating,
  onEdit,
  onCancelEdit,
  onUpdate,
  onDelete,
}: VariantsListProps) {
  if (isLoading) {
    return <div className="text-center py-8 text-slate-500">Đang tải...</div>
  }

  if (variants.length === 0) {
    return (
      <div className="text-center py-8 text-slate-500">
        Chưa có biến thể nào. Hãy tạo biến thể mới.
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {variants.map((variant) => (
        <VariantItem
          key={variant.id}
          variant={variant}
          isEditing={editingVariantId === variant.id}
          onEdit={() => onEdit(variant.id)}
          onCancelEdit={onCancelEdit}
          onUpdate={(updates) => onUpdate(variant, updates)}
          onDelete={() => onDelete(variant)}
          isUpdating={isUpdating}
        />
      ))}
    </div>
  )
})

export default VariantsList

