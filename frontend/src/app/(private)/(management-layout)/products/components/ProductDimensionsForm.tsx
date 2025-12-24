"use client"

import React, { memo } from "react"
import { FloatInputVi } from "@/components/common/form/NumberInput"

interface ProductDimensionsFormProps {
  weight: number | null
  length: number | null
  width: number | null
  height: number | null
  onWeightChange: (value: number | null) => void
  onLengthChange: (value: number | null) => void
  onWidthChange: (value: number | null) => void
  onHeightChange: (value: number | null) => void
}

const ProductDimensionsForm = memo(function ProductDimensionsForm({
  weight,
  length,
  width,
  height,
  onWeightChange,
  onLengthChange,
  onWidthChange,
  onHeightChange,
}: ProductDimensionsFormProps) {
  return (
    <div className="mb-3 border-t border-line pt-3">
      <h4 className="text-sm font-semibold text-slate-700 mb-3">Kích thước và khối lượng</h4>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <FloatInputVi
            label="Khối lượng (gram)"
            value={weight}
            onChange={onWeightChange}
            placeholder="0"
            right={<span className="text-slate-500 text-xs">g</span>}
          />
        </div>
        <div>
          <FloatInputVi
            label="Chiều dài (cm)"
            value={length}
            onChange={onLengthChange}
            placeholder="0"
            right={<span className="text-slate-500 text-xs">cm</span>}
          />
        </div>
        <div>
          <FloatInputVi
            label="Chiều rộng (cm)"
            value={width}
            onChange={onWidthChange}
            placeholder="0"
            right={<span className="text-slate-500 text-xs">cm</span>}
          />
        </div>
        <div>
          <FloatInputVi
            label="Chiều cao (cm)"
            value={height}
            onChange={onHeightChange}
            placeholder="0"
            right={<span className="text-slate-500 text-xs">cm</span>}
          />
        </div>
      </div>
    </div>
  )
})

export default ProductDimensionsForm

