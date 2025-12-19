"use client"

import { memo, useEffect } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderFormSchema } from "../../../order-form/schemas/order-form.schema"
import { useProviderConfig } from "@/components/common/order-shipment/hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { IntegrationConfig } from "@/features/integration-config"

/**
 * Parse address string từ GHTK để lấy provinceId và districtId
 * Format: "... , Quận/Huyện X, Tỉnh/TP Y"
 * Ví dụ: "70-72 song hành cao tốc, Khu đô Thị Lackaview City, Phường An Phú, Quận 2, TP Hồ Chí Minh"
 */
export const parseGHTKAddress = (address: string): { provinceId: string; districtId: string } => {
  if (!address) {
    return { provinceId: "", districtId: "" }
  }

  // Split bằng dấu phẩy và trim
  const parts = address.split(",").map((part) => part.trim()).filter(Boolean)

  if (parts.length < 2) {
    return { provinceId: "", districtId: "" }
  }

  // Lấy phần tử cuối cùng (province)
  const provincePart = parts[parts.length - 1]
  // Lấy phần tử gần cuối (district)
  const districtPart = parts[parts.length - 2]

  // Extract province name (bỏ prefix như "TP", "Tỉnh", "Thành phố")
  const provinceId = provincePart.trim()

  // Extract district name (bỏ prefix như "Quận", "Huyện", "Thị xã", "Thành phố")
  const districtId = districtPart.trim()

  return { provinceId, districtId }
}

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

    if (selected) {
      setValue("pickName", selected.name || "")
      setValue("pickPhone", selected.phone || "")
      setValue("pickAddress", selected.address || "")

      // Parse address để lấy provinceId và districtId cho GHTK
      const { provinceId, districtId } = parseGHTKAddress(selected.address || "")
      setValue("pickProviderProvinceId", provinceId)
      setValue("pickProviderDistrictId", districtId)
      setValue("pickProviderWardId", selected.wardId || "")
    } else {
      // Reset khi không có selection
      setValue("pickName", "")
      setValue("pickPhone", "")
      setValue("pickAddress", "")
      setValue("pickProviderProvinceId", "")
      setValue("pickProviderDistrictId", "")
      setValue("pickProviderWardId", "")
    }
  }, [shopId, pickAddresses, setValue])

  return (
    <div className="grid grid-cols-1 gap-4">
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
