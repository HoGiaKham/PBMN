"use client"

import React, { useState, useEffect, useCallback, memo } from "react"
import type { ProductVariant, UpdateProductVariantDto } from "@/features/products/types/product-variant.types"
import Button from "@/components/common/button/Button"
import { FloatInputVi } from "@/components/common/form/NumberInput"
import { QuantityInputVi } from "@/components/common/form/NumberInput"
import { BaseTextInput } from "@/components/common/form/BaseTextInput"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import StatusBadge from "@/components/common/StatusBadge"
import { LuPencilLine, LuTrash2 } from "react-icons/lu"

interface VariantItemProps {
  variant: ProductVariant
  isEditing: boolean
  onEdit: () => void
  onCancelEdit: () => void
  onUpdate: (updates: UpdateProductVariantDto) => void
  onDelete: () => void
  isUpdating: boolean
}

const VariantItem = memo(function VariantItem({
  variant,
  isEditing,
  onEdit,
  onCancelEdit,
  onUpdate,
  onDelete,
  isUpdating,
}: VariantItemProps) {
  const [name, setName] = useState<string>(variant.name || "")
  const [price, setPrice] = useState<number | null>(variant.price)
  const [stock, setStock] = useState<number | null>(variant.stock)
  const [isActive, setIsActive] = useState(variant.isActive)

  useEffect(() => {
    if (isEditing) {
      setName(variant.name || "")
      setPrice(variant.price)
      setStock(variant.stock)
      setIsActive(variant.isActive)
    }
  }, [isEditing, variant])

  const handleSave = useCallback(() => {
    onUpdate({
      name: name.trim() || null,
      price: price || undefined,
      stock: stock || undefined,
      isActive,
    })
  }, [name, price, stock, isActive, onUpdate])

  return (
    <div className="border border-line rounded-lg p-4 bg-white hover:bg-slate-50 transition-colors">
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            {isEditing ? (
              <div className="flex-1">
                <BaseTextInput
                  label="Tên biến thể"
                  value={name}
                  onChange={setName}
                  placeholder="Nhập tên biến thể"
                />
              </div>
            ) : (
              <>
                <span className="font-semibold text-slate-900">
                  {variant.name || variant.sku}
                </span>
                <span className="text-xs text-slate-500">(SKU: {variant.sku})</span>
              </>
            )}
            <StatusBadge
              variant={variant.isActive ? "active" : "inactive"}
              label={variant.isActive ? "Hoạt động" : "Tạm dừng"}
            />
          </div>
          {isEditing ? (
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Giá</label>
                <FloatInputVi value={price} onChange={setPrice} placeholder="Giá" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Số lượng</label>
                <QuantityInputVi value={stock} onChange={setStock} placeholder="Số lượng" />
              </div>
              <div className="flex items-end">
                <ToggleSwitch label="Kích hoạt" checked={isActive} onChange={setIsActive} />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3 text-sm">
              <div>
                <span className="text-slate-500">Giá: </span>
                <span className="font-medium">
                  {new Intl.NumberFormat("vi-VN", {
                    style: "currency",
                    currency: "VND",
                  }).format(variant.price)}
                </span>
              </div>
              <div>
                <span className="text-slate-500">Số lượng: </span>
                <span className="font-medium">{variant.stock}</span>
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 ml-4">
          {isEditing ? (
            <>
              <Button variant="outline" size="sm" onClick={onCancelEdit} disabled={isUpdating}>
                Hủy
              </Button>
              <Button variant="primary" size="sm" onClick={handleSave} disabled={isUpdating}>
                {isUpdating ? "Đang lưu..." : "Lưu"}
              </Button>
            </>
          ) : (
            <>
              <button
                onClick={onEdit}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                title="Chỉnh sửa"
              >
                <LuPencilLine size={16} />
              </button>
              <button
                onClick={onDelete}
                className="p-2 text-red-600 hover:bg-red-50 rounded transition-colors"
                title="Xóa"
              >
                <LuTrash2 size={16} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
})

export default VariantItem

