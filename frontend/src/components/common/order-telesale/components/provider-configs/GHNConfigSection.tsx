"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import type { IntegrationConfig } from "@/features/integration-config"
import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../../../order-form/schemas/order-form.schema"

interface GHNConfigSectionProps {
  selectedConfig: IntegrationConfig | null
  disabled?: boolean
}

/**
 * GHN-specific configuration section cho order form
 * Shops từ backend, service types hard-coded
 */
const GHNConfigSection = memo(({ selectedConfig, disabled = false }: GHNConfigSectionProps) => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<OrderFormSchema>()

  // Fetch shops từ backend qua hook
  const { shops, loading: loadingShops } = useProviderConfig(selectedConfig)

  const shopId = watch("providerConfig.shopId")

  return (
    <div className="grid grid-cols-1 gap-4">
      {/* Shop Selection */}
      <div className="space-y-2">
        {loadingShops ? (
          <>
            <label className="text-xs font-semibold text-slate-600">Địa chỉ lấy hàng</label>
            <div className="h-10 bg-slate-200 rounded animate-pulse" />
          </>
        ) : shops.length > 0 ? (
          <DefaultSelectDropdown
            label="Địa chỉ lấy hàng"
            options={shops}
            value={shopId || null}
            onChange={(shop) => !disabled && setValue("providerConfig.shopId", shop?.id || "")}
            getLabel={(shop) => shop.name || shop.id}
            getValue={(shop) => shop.id}
            placeholder="Chọn địa chỉ lấy hàng"
            buttonClassName="!py-1.5 !text-xs"
            disabled={disabled}
            allowClear
          />
        ) : null}
        {errors.providerConfig?.shopId && (
          <p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
        )}
      </div>
    </div>
  )
})

GHNConfigSection.displayName = "GHNConfigSection"

export default GHNConfigSection
