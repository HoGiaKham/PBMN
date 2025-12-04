"use client"

import { memo, useEffect } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import { useProviderConfig } from "../../hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

/**
 * GHTK-specific configuration section
 * Có pick address selection và COD fields
 */
const GHTKConfigSection = memo(() => {
  const { watch, setValue, formState: { errors } } = useFormContext<OrderShipmentFormData>()
  const { selectedConfig } = useOrderShipmentContext()
  const { shops: pickAddresses } = useProviderConfig(selectedConfig)

  const codAmount = watch("codAmount")
  const codFailedAmount = watch("codFailedAmount")
  const pickAddressId = watch("providerConfig.shopId")

  // Auto-fill pick address khi chọn
  useEffect(() => {
    if (pickAddressId && pickAddresses.length > 0) {
      const selectedAddress = pickAddresses.find(addr => addr.id === pickAddressId)
      if (selectedAddress) {
        setValue("pick.name", selectedAddress.name || "")
        setValue("pick.phone", selectedAddress.phone || "")
        setValue("pick.address", selectedAddress.address || "")
      }
    }
  }, [pickAddressId, pickAddresses, setValue])

  return (
    <div className="space-y-3">
      {/* Pick Address Selection */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-600">Địa chỉ lấy hàng</label>
        <DefaultSelectDropdown
          options={pickAddresses}
          value={pickAddressId || null}
          onChange={(opt) => setValue("providerConfig.shopId", opt?.id || "")}
          getLabel={(opt) => opt.name}
          getValue={(opt) => opt.id}
          placeholder="Chọn địa chỉ lấy hàng"
          buttonClassName="input-normal"
          allowClear
        />
      </div>

      {/* COD Amount Fields */}
      <div className="grid grid-cols-2 gap-3">
        {/* COD Amount */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Số tiền COD</label>
          <input
            type="number"
            value={codAmount}
            onChange={(e) => setValue("codAmount", Number(e.target.value))}
            placeholder="0"
            className="input-normal"
            min="0"
          />
          {errors.codAmount && (
            <p className="text-xs text-red-600">{errors.codAmount.message}</p>
          )}
        </div>

        {/* COD Failed Amount */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Số tiền COD thất bại</label>
          <input
            type="number"
            value={codFailedAmount}
            onChange={(e) => setValue("codFailedAmount", Number(e.target.value))}
            placeholder="50000"
            className="input-normal"
            min="0"
          />
          {errors.codFailedAmount && (
            <p className="text-xs text-red-600">{errors.codFailedAmount.message}</p>
          )}
        </div>
      </div>
    </div>
  )
})

GHTKConfigSection.displayName = "GHTKConfigSection"

export default GHTKConfigSection

