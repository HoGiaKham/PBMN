"use client"

import { memo } from "react"
import { useFormContext } from "react-hook-form"
import { LOCALE } from "@/lib/constants"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"

/**
 * Section hiển thị tổng kết về số kiện và trọng lượng
 */
const PackageSummarySection = memo(() => {
  const { watch } = useFormContext<OrderShipmentFormData>()
  const items = watch("items") || []

  // Calculate totals - no need useMemo, calculation is cheap
  // Số kiện hàng: mỗi sản phẩm = 1 kiện
  const totalPackages = items.length

  // Tổng trọng lượng (gram)
  const totalWeight = items.reduce((sum, item) => {
    return sum + item.weight * item.quantity
  }, 0)

  // Convert to kg for display
  const totalWeightKg = totalWeight / 1000

  return (
    <section className="p-4 border-b border-line bg-slate-50">
      <div className="grid grid-cols-2 gap-4">
        {/* Package Count */}
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-slate-600 mb-1">Số kiện hàng</span>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold text-primary">{totalPackages}</span>
            <span className="text-sm text-slate-500">kiện</span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Mỗi sản phẩm = 1 kiện</p>
        </div>

        {/* Total Weight */}
        <div className="flex flex-col">
          <span className="text-xs font-semibold text-slate-600 mb-1">Tổng trọng lượng</span>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-bold text-primary">{totalWeightKg.toFixed(2)}</span>
            <span className="text-sm text-slate-500">kg</span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            ({totalWeight.toLocaleString(LOCALE)} gram)
          </p>
        </div>
      </div>
    </section>
  )
})

PackageSummarySection.displayName = "PackageSummarySection"

export default PackageSummarySection
