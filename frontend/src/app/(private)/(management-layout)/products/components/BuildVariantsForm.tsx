"use client"

import React, { memo, useCallback } from "react"
import Button from "@/components/common/button/Button"
import { FloatInputVi } from "@/components/common/form/NumberInput"
import { QuantityInputVi } from "@/components/common/form/NumberInput"
import ToggleSwitch from "@/components/common/form/ToggleSwitch"
import { LuPlus } from "react-icons/lu"
import AttributeForm from "./AttributeForm"
import type { AttributeFormData } from "./AttributeForm"

interface BuildVariantsFormProps {
  attributes: AttributeFormData[]
  basePrice: number | null
  baseStock: number | null
  baseIsActive: boolean
  isPending: boolean
  onAttributesChange: (attributes: AttributeFormData[]) => void
  onBasePriceChange: (price: number | null) => void
  onBaseStockChange: (stock: number | null) => void
  onBaseIsActiveChange: (isActive: boolean) => void
  onAddAttribute: () => void
  onBuild: () => void
  onCancel: () => void
}

const BuildVariantsForm = memo(function BuildVariantsForm({
  attributes,
  basePrice,
  baseStock,
  baseIsActive,
  isPending,
  onAttributesChange,
  onBasePriceChange,
  onBaseStockChange,
  onBaseIsActiveChange,
  onAddAttribute,
  onBuild,
  onCancel,
}: BuildVariantsFormProps) {
  const handleAttributeUpdate = useCallback(
    (index: number, attribute: AttributeFormData) => {
      const newAttributes = [...attributes]
      newAttributes[index] = attribute
      onAttributesChange(newAttributes)
    },
    [attributes, onAttributesChange],
  )

  const handleAttributeRemove = useCallback(
    (index: number) => {
      const newAttributes = attributes.filter((_, i) => i !== index)
      onAttributesChange(newAttributes)
    },
    [attributes, onAttributesChange],
  )

  const handleAddAttributeValue = useCallback(
    (attrIndex: number) => {
      const newAttributes = [...attributes]
      newAttributes[attrIndex].values.push({ value: "" })
      onAttributesChange(newAttributes)
    },
    [attributes, onAttributesChange],
  )

  const handleRemoveAttributeValue = useCallback(
    (attrIndex: number, valueIndex: number) => {
      const newAttributes = [...attributes]
      newAttributes[attrIndex].values = newAttributes[attrIndex].values.filter(
        (_, i) => i !== valueIndex,
      )
      onAttributesChange(newAttributes)
    },
    [attributes, onAttributesChange],
  )

  return (
    <div className="border border-line rounded-lg p-4 bg-slate-50">
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Giá cơ bản *</label>
          <FloatInputVi value={basePrice} onChange={onBasePriceChange} placeholder="Nhập giá" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">Số lượng cơ bản</label>
          <QuantityInputVi
            value={baseStock}
            onChange={onBaseStockChange}
            placeholder="Nhập số lượng"
          />
        </div>
        <div className="flex items-end">
          <ToggleSwitch label="Kích hoạt" checked={baseIsActive} onChange={onBaseIsActiveChange} />
        </div>
      </div>

      {/* Attributes */}
      <div className="space-y-4">
        {attributes.map((attr, attrIndex) => (
          <AttributeForm
            key={attrIndex}
            attribute={attr}
            index={attrIndex}
            onUpdate={handleAttributeUpdate}
            onRemove={handleAttributeRemove}
            onAddValue={handleAddAttributeValue}
            onRemoveValue={handleRemoveAttributeValue}
          />
        ))}
        <Button variant="outline" onClick={onAddAttribute} className="w-full">
          <LuPlus size={16} className="mr-2" />
          Thêm thuộc tính
        </Button>
      </div>

      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          Hủy
        </Button>
        <Button variant="primary" onClick={onBuild} disabled={isPending}>
          {isPending ? "Đang tạo..." : "Tạo biến thể"}
        </Button>
      </div>
    </div>
  )
})

export default BuildVariantsForm

