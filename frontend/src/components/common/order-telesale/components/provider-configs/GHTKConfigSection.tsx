"use client"

import { memo, useEffect } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../../../order-form/schemas/order-form.schema"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { IntegrationConfig } from "@/features/integration-config"

interface GHTKConfigSectionProps {
  selectedConfig: IntegrationConfig | null
  disabled?: boolean
}

/**
 * GHTK-specific configuration section cho order form
 * Có pick address selection
 */
const GHTKConfigSection = memo(({ selectedConfig, disabled = false }: GHTKConfigSectionProps) => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<OrderFormSchema>()
  const { shops: pickAddresses } = useProviderConfig(selectedConfig)

  const shopId = watch("providerConfig.shopId")

  useEffect(() => {
    const selected = pickAddresses.find((inv) => inv.id === shopId)
    setValue("pickName", selected?.name || "")
    setValue("pickPhone", selected?.phone || "")
    setValue("pickAddress", selected?.address || "")
    setValue("pickProviderProvinceId", selected?.provinceId || "")
    setValue("pickProviderDistrictId", selected?.districtId || "")
    setValue("pickProviderWardId", selected?.wardId || "")
  }, [shopId, pickAddresses, setValue])

  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Pick Address Selection */}
      <div className="space-y-2">
        <DefaultSelectDropdown
          label="Địa chỉ lấy hàng"
          options={pickAddresses}
          value={shopId || null}
          onChange={(opt) => !disabled && setValue("providerConfig.shopId", opt?.id || "")}
          getLabel={(opt) => opt.name}
          getValue={(opt) => opt.id}
          placeholder="Chọn địa chỉ lấy hàng"
          buttonClassName="!py-1.5 !text-xs"
          disabled={disabled}
          allowClear
        />
        {errors.providerConfig?.shopId && (
          <p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
        )}
      </div>
    </div>
  )
})

GHTKConfigSection.displayName = "GHTKConfigSection"

export default GHTKConfigSection
