"use client"

import { memo, useEffect, useRef } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import { useProviderConfig } from "../../hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

/**
 * GHN-specific configuration section
 * Shops từ backend, service types hard-coded
 */
const GHNConfigSection = memo(() => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<OrderShipmentFormData>()
  const { selectedConfig } = useOrderShipmentContext()

  // Fetch shops từ backend qua hook
  const { shops, loading: loadingShops } = useProviderConfig(selectedConfig)

  const shopId = watch("providerConfig.shopId")

  const codAmount = watch("codAmount")
  const codFailedAmount = watch("codFailedAmount")

  // Track shopId đã auto-fill để tránh auto-fill lại
  const autoFilledShopIdRef = useRef<string | null>(null)

  // Auto-fill pick address khi shops load xong và có shopId trong form
  useEffect(() => {
    if (!loadingShops && shops.length > 0 && shopId && shopId !== autoFilledShopIdRef.current) {
      const selectedShop = shops.find((shop) => shop.id === shopId)
      if (selectedShop) {
        // Auto-fill pick address từ shop data
        setValue("pick.name", selectedShop.name || "")
        setValue("pick.phone", selectedShop.phone || "")
        setValue("pick.address", selectedShop.address || "")
        setValue("pick.providerProvinceId", selectedShop.provinceId || "")
        setValue("pick.providerDistrictId", selectedShop.districtId || "")
        setValue("pick.providerWardId", selectedShop.wardId || "")
        autoFilledShopIdRef.current = shopId
      }
    } else if (!shopId) {
      // Reset khi shopId bị xóa
      autoFilledShopIdRef.current = null
    }
  }, [shops, loadingShops, shopId, setValue])

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3">
        {/* Shop Selection */}
        <div className="space-y-1.5">
          <DefaultSelectDropdown
            options={shops}
            label="Địa chỉ lấy hàng"
            value={shopId || null}
            onChange={(shop) => {
              setValue("providerConfig.shopId", shop?.id || "")
              // Tự động set pick address từ shop khi chọn
              if (shop) {
                setValue("pick.name", shop.name || "")
                setValue("pick.phone", shop.phone || "")
                setValue("pick.address", shop.address || "")
                setValue("pick.providerProvinceId", shop.provinceId || "")
                setValue("pick.providerDistrictId", shop.districtId || "")
                setValue("pick.providerWardId", shop.wardId || "")
              } else {
                // Reset pick khi clear selection
                setValue("pick.name", "")
                setValue("pick.phone", "")
                setValue("pick.address", "")
                setValue("pick.providerProvinceId", "")
                setValue("pick.providerDistrictId", "")
                setValue("pick.providerWardId", "")
              }
            }}
            getLabel={(shop) => `${shop.id} - ${shop.name}`}
            getValue={(shop) => shop.id}
            placeholder="Chọn địa chỉ lấy hàng"
            buttonClassName="input-normal"
            disabled={loadingShops || shops.length === 0}
            allowClear
          />
          {errors.providerConfig?.shopId && (
            <p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
          )}
        </div>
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
          {errors.codAmount && <p className="text-xs text-red-600">{errors.codAmount.message}</p>}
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

GHNConfigSection.displayName = "GHNConfigSection"

export default GHNConfigSection
