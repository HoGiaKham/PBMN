"use client"

import { memo } from "react"
import { IntegrationProvider, getProviderName } from "@/lib/shared/enums/integration.enums"
import { ShippingProvider, ShippingProviderNameMap } from "@/lib/shared/enums/order.enums"
import type { IntegrationConfig } from "../../types"

interface SelectedShippingProviderDisplayProps {
  shippingProvider: ShippingProvider | null | undefined
  selectedConfig: IntegrationConfig | null
}

/**
 * Component hiển thị đơn vị vận chuyển đã chọn (readonly)
 * Hỗ trợ cả INTERNAL và external providers
 */
const SelectedShippingProviderDisplay = memo(
  ({ shippingProvider, selectedConfig }: SelectedShippingProviderDisplayProps) => {
    const isInternal = shippingProvider === ShippingProvider.INTERNAL

    // Xác định tên hiển thị
    const displayName = isInternal
      ? ShippingProviderNameMap[ShippingProvider.INTERNAL]
      : selectedConfig?.name || "Unknown"

    // Xác định provider name để hiển thị
    const providerLabel = isInternal
      ? "Nội bộ"
      : selectedConfig
        ? getProviderName(selectedConfig.provider)
        : "Unknown"

    return (
      <div className="bg-slate-50 border border-slate-200 rounded p-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500 mb-1">Đơn vị vận chuyển đã chọn</p>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-semibold text-slate-900">{displayName}</span>
              <span className="text-[0.65rem] text-slate-500 uppercase tracking-wide">
                {providerLabel}
              </span>
            </div>
          </div>
          <div className="text-xs text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
            Đã cố định
          </div>
        </div>
      </div>
    )
  },
)

SelectedShippingProviderDisplay.displayName = "SelectedShippingProviderDisplay"

export default SelectedShippingProviderDisplay
