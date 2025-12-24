"use client"

import React, { memo, useCallback } from "react"
import type { Product, CreateProductDto } from "@/features/products/types/product.types"
import type { ProductCategory } from "@/features/products"
import Button from "@/components/common/button/Button"
import { BaseTextInput } from "@/components/common/form"
import { QuantityInputVi } from "@/components/common/form/NumberInput"
import { FloatInputVi } from "@/components/common/form/NumberInput"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import ProductDimensionsForm from "./ProductDimensionsForm"

interface ProductFormModeProps {
  product?: Product
  name: string
  quantity: number | null
  price: number | null
  taxName: string
  categoryId: string | null
  isActive: boolean
  unit: string
  weight: number | null
  length: number | null
  width: number | null
  height: number | null
  categories: ProductCategory[]
  loading: boolean
  onNameChange: (value: string) => void
  onQuantityChange: (value: number | null) => void
  onPriceChange: (value: number | null) => void
  onTaxNameChange: (value: string) => void
  onCategoryIdChange: (categoryId: string | null) => void
  onIsActiveChange: (value: boolean) => void
  onUnitChange: (value: string) => void
  onWeightChange: (value: number | null) => void
  onLengthChange: (value: number | null) => void
  onWidthChange: (value: number | null) => void
  onHeightChange: (value: number | null) => void
  onSubmit: (e: React.FormEvent) => void
  onCancel: () => void
}

const ProductFormMode = memo(function ProductFormMode({
  product,
  name,
  quantity,
  price,
  taxName,
  categoryId,
  isActive,
  unit,
  weight,
  length,
  width,
  height,
  categories,
  loading,
  onNameChange,
  onQuantityChange,
  onPriceChange,
  onTaxNameChange,
  onCategoryIdChange,
  onIsActiveChange,
  onUnitChange,
  onWeightChange,
  onLengthChange,
  onWidthChange,
  onHeightChange,
  onSubmit,
  onCancel,
}: ProductFormModeProps) {
  const handleCategoryChange = useCallback(
    (cat: ProductCategory | null) => {
      onCategoryIdChange(cat ? cat.id : null)
    },
    [onCategoryIdChange],
  )

  return (
    <div className="min-w-[600px] bg-white rounded-md w-full">
      <form onSubmit={onSubmit}>
        <div className="p-4">
          <div className="mb-3">
            <BaseTextInput
              label="Tên sản phẩm"
              value={name}
              onChange={onNameChange}
              required
            />
          </div>

          <div className="mb-3">
            <DefaultSelectDropdown
              options={categories}
              value={categoryId}
              onChange={handleCategoryChange}
              getLabel={(cat) => cat.name}
              getValue={(cat) => cat.id}
              label="Danh mục"
              placeholder="Chọn danh mục..."
              allowClear
              clearLabel="Không có danh mục"
            />
          </div>

          <div className="mb-3">
            <QuantityInputVi
              label="Số lượng"
              value={quantity}
              onChange={onQuantityChange}
              placeholder="0"
            />
          </div>

          <div className="mb-3">
            <FloatInputVi
              label="Giá (VND)"
              value={price}
              onChange={onPriceChange}
              placeholder="0"
              required
              right={<span className="text-slate-500">₫</span>}
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Tên sản phẩm theo thuế"
              value={taxName}
              onChange={onTaxNameChange}
              placeholder="Tùy chọn"
            />
          </div>

          <div className="mb-3">
            <BaseTextInput
              label="Đơn vị"
              value={unit}
              onChange={onUnitChange}
              placeholder="Ví dụ: Lít, Kg, Chai..."
            />
          </div>

          <ProductDimensionsForm
            weight={weight}
            length={length}
            width={width}
            height={height}
            onWeightChange={onWeightChange}
            onLengthChange={onLengthChange}
            onWidthChange={onWidthChange}
            onHeightChange={onHeightChange}
          />

          <div className="mb-5 flex items-center gap-3">
            <ToggleSwitch
              id="isActive"
              name="isActive"
              checked={isActive}
              onChange={onIsActiveChange}
              label="Trạng thái hoạt động"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-line p-4">
          <Button type="button" variant="secondary" className="px-6" onClick={onCancel} disabled={loading}>
            {product ? "Hủy" : "Đóng"}
          </Button>
          <Button type="submit" className="px-6" disabled={loading}>
            {loading ? "Đang lưu..." : product ? "Lưu thay đổi" : "Tạo mới"}
          </Button>
        </div>
      </form>
    </div>
  )
})

export default ProductFormMode

