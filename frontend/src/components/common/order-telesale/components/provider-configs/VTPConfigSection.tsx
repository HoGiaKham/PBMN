"use client"

import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import type { IntegrationConfig } from "@/features/integration-config"
import { memo, useEffect } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../../../order-form/schemas/order-form.schema"

interface VTPConfigSectionProps {
  selectedConfig: IntegrationConfig | null
  disabled?: boolean
}

/**
 * ViettelPost-specific configuration section cho order form
 * Chọn inventory (kho/bưu cục)
 */
const VTPConfigSection = memo(({ selectedConfig, disabled = false }: VTPConfigSectionProps) => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<OrderFormSchema>()
  const { inventories } = useProviderConfig(selectedConfig)

  const shopId = watch("providerConfig.shopId") // Dùng shopId để lưu shopId

  useEffect(() => {
    const selectedInventory = inventories.find((inv) => inv.id === shopId)

    setValue("pickName", selectedInventory?.name || "")
    setValue("pickPhone", selectedInventory?.phone || "")
    setValue("pickAddress", selectedInventory?.address || "")
    setValue("pickProviderProvinceId", selectedInventory?.provinceId || "")
    setValue("pickProviderDistrictId", selectedInventory?.districtId || "")
    setValue("pickProviderWardId", selectedInventory?.wardId || "")
  }, [shopId, inventories, setValue])

  return (
    <div className="grid grid-cols-2 gap-4">
      {/* Inventory Selection */}
      <div className="space-y-2">
        <DefaultSelectDropdown
          label="Địa chỉ lấy hàng"
          options={inventories}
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

VTPConfigSection.displayName = "VTPConfigSection"

export default VTPConfigSection
