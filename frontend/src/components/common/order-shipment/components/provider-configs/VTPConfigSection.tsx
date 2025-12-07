"use client"

import { memo, useEffect } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import { useProviderConfig } from "../../hooks/useProviderConfig"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

/**
 * ViettelPost-specific configuration section
 * Chọn inventory (kho/bưu cục) và COD fields
 */
const VTPConfigSection = memo(() => {
  const { watch, setValue, formState: { errors } } = useFormContext<OrderShipmentFormData>()
  const { selectedConfig } = useOrderShipmentContext()

  // Fetch inventories từ backend qua hook
  const { inventories, loading: loadingInventories } = useProviderConfig(selectedConfig)

  const inventoryId = watch("providerConfig.shopId") // Dùng shopId để lưu inventoryId
  const codAmount = watch("codAmount")
  const codFailedAmount = watch("codFailedAmount")

  // Auto-select first inventory khi load xong
  useEffect(() => {
    if (inventories.length > 0 && !inventoryId) {
      setValue("providerConfig.shopId", inventories[0].id)
    }
  }, [inventories, inventoryId, setValue])

  // Auto-fill pick address khi inventory thay đổi
  useEffect(() => {
    if (inventoryId && inventories.length > 0) {
      const selectedInventory = inventories.find(inv => inv.id === inventoryId)
      if (selectedInventory) { 
        // Set pick address từ inventory data
        setValue("pick.name", selectedInventory.name || "")
        setValue("pick.phone", selectedInventory.phone || "")
        setValue("pick.address", selectedInventory.address || "")
        // VTP inventory có provinceId, districtId, wardId - đây là provider IDs (strings)
        // Set provider IDs từ inventory
        setValue("pick.providerProvinceId", selectedInventory.provinceId || "")
        setValue("pick.providerDistrictId", selectedInventory.districtId || "")
        setValue("pick.providerWardId", selectedInventory.wardId || "")
      }
    }
  }, [inventoryId, inventories, setValue])

  return (
    <div className="space-y-3">
      {/* Inventory Selection */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-600">Kho/Bưu cục *</label>
        {loadingInventories ? (
          <div className="h-10 bg-slate-200 rounded animate-pulse" />
        ) : (
          <DefaultSelectDropdown
            options={inventories}
            value={inventoryId || null}
            onChange={(opt) => {
              setValue("providerConfig.shopId", opt?.id || "")
              // Tự động set pick address từ inventory khi chọn
              if (opt) {
                setValue("pick.name", opt.name || "")
                setValue("pick.phone", opt.phone || "")
                setValue("pick.address", opt.address || "")
                // Set provider IDs từ inventory
                setValue("pick.providerProvinceId", opt.provinceId || "")
                setValue("pick.providerDistrictId", opt.districtId || "")
                setValue("pick.providerWardId", opt.wardId || "")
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
            getLabel={(opt) => `${opt.name}`}
            getValue={(opt) => opt.id}
            placeholder="Chọn kho/bưu cục"
            buttonClassName="input-normal" 
          />
        )}
        {errors.providerConfig?.shopId && (
          <p className="text-xs text-red-600">{errors.providerConfig.shopId.message}</p>
        )}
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

VTPConfigSection.displayName = "VTPConfigSection"

export default VTPConfigSection

