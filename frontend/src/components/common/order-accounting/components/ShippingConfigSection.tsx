"use client"

import { memo } from "react"
import type { Order, OrderShipment } from "@/features/orders"
import type { IntegrationConfig } from "@/features/integration-config"
import { ShippingProvider, ShippingProviderNameMap } from "@/lib/shared/enums/order.enums"
import { getProviderName } from "@/lib/shared/enums/integration.enums"
import { formatCurrency } from "@/lib/server/formatCurrency"
import SelectedShippingProviderDisplay from "./SelectedShippingProviderDisplay"

interface ShippingConfigSectionProps {
  order: Order | null
  shipment: OrderShipment | null | undefined
  selectedConfig: IntegrationConfig | null
  configs: IntegrationConfig[]
}

/**
 * Section hiển thị shipping config (read-only)
 * Hiển thị config đã chọn và COD amount
 */
const ShippingConfigSection = memo(
  ({ order, shipment, selectedConfig, configs }: ShippingConfigSectionProps) => {
    const shippingProvider = shipment?.shippingProvider
    const codAmount = shipment?.codAmount || 0

    const isInternal = shippingProvider === ShippingProvider.INTERNAL

    return (
      <section className="p-4 space-y-3 border-b border-line">
        <div className="space-y-4">
          {/* Config Selection - Readonly Display */}
          <div>
            {(isInternal || selectedConfig) && (
              <SelectedShippingProviderDisplay
                shippingProvider={shippingProvider || undefined}
                selectedConfig={selectedConfig}
              />
            )}

            {!isInternal && !selectedConfig && (
              <p className="text-sm text-slate-500">
                Chưa có cấu hình vận chuyển được chọn
              </p>
            )}
          </div>

          {/* COD Amount Field - Read-only */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Số tiền COD</label>
              <input
                type="text"
                value={codAmount > 0 ? formatCurrency(codAmount) : "0"}
                className="input-normal bg-slate-100 cursor-not-allowed"
                disabled
                readOnly
              />
            </div>
          </div>
        </div>
      </section>
    )
  },
)

ShippingConfigSection.displayName = "ShippingConfigSection"

export default ShippingConfigSection
