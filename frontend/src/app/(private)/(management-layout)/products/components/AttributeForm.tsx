"use client"

import React, { memo, useCallback } from "react"
import { BaseTextInput } from "@/components/common/form"
import { LuPlus, LuTrash2, LuX } from "react-icons/lu"
import Button from "@/components/common/button/Button"

export interface AttributeFormData {
  code: string
  name: string
  values: Array<{ value: string }>
}

interface AttributeFormProps {
  attribute: AttributeFormData
  index: number
  onUpdate: (index: number, attribute: AttributeFormData) => void
  onRemove: (index: number) => void
  onAddValue: (attrIndex: number) => void
  onRemoveValue: (attrIndex: number, valueIndex: number) => void
}

const AttributeForm = memo(function AttributeForm({
  attribute,
  index,
  onUpdate,
  onRemove,
  onAddValue,
  onRemoveValue,
}: AttributeFormProps) {
  const handleCodeChange = useCallback(
    (value: string) => {
      onUpdate(index, { ...attribute, code: value })
    },
    [attribute, index, onUpdate],
  )

  const handleNameChange = useCallback(
    (value: string) => {
      onUpdate(index, { ...attribute, name: value })
    },
    [attribute, index, onUpdate],
  )

  const handleValueChange = useCallback(
    (valueIndex: number, value: string) => {
      const newValues = [...attribute.values]
      newValues[valueIndex] = { value }
      onUpdate(index, { ...attribute, values: newValues })
    },
    [attribute, index, onUpdate],
  )

  const handleRemove = useCallback(() => {
    onRemove(index)
  }, [index, onRemove])

  const handleAddValue = useCallback(() => {
    onAddValue(index)
  }, [index, onAddValue])

  const handleRemoveValue = useCallback(
    (valueIndex: number) => {
      onRemoveValue(index, valueIndex)
    },
    [index, onRemoveValue],
  )

  return (
    <div className="border border-slate-300 rounded-lg p-4 bg-white">
      <div className="flex items-center justify-between mb-3">
        <h4 className="font-medium text-slate-900">Thuộc tính {index + 1}</h4>
        <button
          onClick={handleRemove}
          className="p-1 text-red-600 hover:bg-red-50 rounded"
          type="button"
        >
          <LuTrash2 size={16} />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <BaseTextInput
          label="Code"
          value={attribute.code}
          onChange={handleCodeChange}
          placeholder="vd: color"
        />
        <BaseTextInput
          label="Tên"
          value={attribute.name}
          onChange={handleNameChange}
          placeholder="vd: Màu sắc"
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-700">Giá trị</label>
          <button
            onClick={handleAddValue}
            className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1"
            type="button"
          >
            <LuPlus size={14} />
            Thêm giá trị
          </button>
        </div>
        {attribute.values.map((val, valIndex) => (
          <div key={valIndex} className="flex items-center gap-2">
            <BaseTextInput
              value={val.value}
              onChange={(value) => handleValueChange(valIndex, value)}
              placeholder="vd: Đỏ"
              className="flex-1"
            />
            <button
              onClick={() => handleRemoveValue(valIndex)}
              className="p-1 text-red-600 hover:bg-red-50 rounded"
              type="button"
            >
              <LuX size={16} />
            </button>
          </div>
        ))}
      </div>
    </div>
  )
})

export default AttributeForm

