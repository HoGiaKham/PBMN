"use client"

import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

/**
 * GHTK Mapped Address Section
 * Sử dụng name-based values thay vì IDs
 */
const GHTKMappedAddressSection = memo(() => {
  const {
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<OrderShipmentFormData>()
  const {
    selectedConfig,
    mappedProvinces,
    mappedDistricts,
    mappedWards,
    loadingMappings,
    loadDistrictsForProvince,
    loadWardsForDistrict,
  } = useOrderShipmentContext()

  const provinceId = watch("customer.provinceId")
  const districtId = watch("customer.districtId")

  // Handle province change - Set cả internalId và providerAddressId
  const handleProvinceChange = (selectedProvince: any) => {
    if (selectedProvince) {
      setValue("customer.provinceId", selectedProvince.internalId)
      setValue("customer.providerProvinceId", selectedProvince.providerAddressId)
      loadDistrictsForProvince(selectedProvince.internalId)
    } else {
      setValue("customer.provinceId", "")
      setValue("customer.providerProvinceId", "")
    }
    setValue("customer.districtId", "")
    setValue("customer.providerDistrictId", "")
    setValue("customer.wardId", "")
    setValue("customer.providerWardId", "")
  }

  // Handle district change - Set cả internalId và providerAddressId
  const handleDistrictChange = (selectedDistrict: any) => {
    if (selectedDistrict) {
      setValue("customer.districtId", selectedDistrict.internalId)
      setValue("customer.providerDistrictId", selectedDistrict.providerAddressId)
      loadWardsForDistrict(selectedDistrict.internalId)
    } else {
      setValue("customer.districtId", "")
      setValue("customer.providerDistrictId", "")
    }
    setValue("customer.wardId", "")
    setValue("customer.providerWardId", "")
  }

  if (!selectedConfig) {
    return null
  }

  return (
    <section className="p-4 space-y-4 border-b border-line">
      <h6 className="text-sm font-semibold text-slate-900">
        Địa chỉ giao hàng (Giao hàng tiết kiệm)
      </h6>

      {/* Địa chỉ chi tiết */}
      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-600">Địa chỉ chi tiết *</label>
        <input
          type="text"
          value={watch("customer.address") || ""}
          onChange={(e) => setValue("customer.address", e.target.value)}
          placeholder="Nhập địa chỉ chi tiết"
          className={`input-normal ${errors.customer?.address ? "border-red-500" : ""}`}
        />
      </div>

      {/* Province / District / Ward */}
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Tỉnh/TP *</label>
          <DefaultSelectDropdown
            options={mappedProvinces}
            value={provinceId || null}
            onChange={handleProvinceChange}
            getLabel={(opt) => opt.providerAddressName}
            getValue={(opt) => opt.internalId}
            placeholder="Chọn tỉnh/TP"
            buttonClassName={`input-normal ${errors.customer?.provinceId ? "border-red-500" : ""}`}
            disabled={loadingMappings}
            allowClear
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Quận/Huyện *</label>
          <DefaultSelectDropdown
            options={mappedDistricts}
            value={districtId || null}
            onChange={handleDistrictChange}
            getLabel={(opt) => opt.providerAddressName}
            getValue={(opt) => opt.internalId}
            placeholder={!provinceId ? "Chọn tỉnh trước" : "Chọn quận/huyện"}
            buttonClassName={`input-normal ${errors.customer?.districtId ? "border-red-500" : ""}`}
            disabled={!provinceId || loadingMappings}
            allowClear
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Phường/Xã *</label>
          <DefaultSelectDropdown
            options={mappedWards}
            value={watch("customer.wardId") || null}
            onChange={(opt) => {
              setValue("customer.wardId", opt?.internalId || "")
              setValue("customer.providerWardId", opt?.providerAddressId || "")
            }}
            getLabel={(opt) => opt.providerAddressName}
            getValue={(opt) => opt.internalId}
            placeholder={!districtId ? "Chọn quận trước" : "Chọn phường/xã"}
            buttonClassName={`input-normal ${errors.customer?.wardId ? "border-red-500" : ""}`}
            disabled={!districtId || loadingMappings}
            allowClear
          />
        </div>
      </div>

      {/* Pick Address (Địa chỉ lấy hàng) - Chỉ hiển thị readonly cho GHTK */}
      <div className="mt-4 pt-4 border-t border-slate-200">
        <h6 className="text-sm font-semibold text-slate-900 mb-3">
          Địa chỉ lấy hàng (Giao hàng tiết kiệm)
        </h6>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Tên kho/shop</label>
            <input
              type="text"
              value={watch("pick.name") || ""}
              onChange={(e) => setValue("pick.name", e.target.value)}
              placeholder="VD: Store 1"
              className="input-normal"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
            <input
              type="text"
              value={watch("pick.phone") || ""}
              onChange={(e) => setValue("pick.phone", e.target.value)}
              placeholder="0987654321"
              className="input-normal"
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Tên thành phố</label>
            <input
              type="text"
              value={watch("pick.providerProvinceId") || ""}
              onChange={(e) => {
                const value = e.target.value
                // GHTK sử dụng name-based, nên providerProvinceId là tên
                setValue("pick.providerProvinceId", value)
              }}
              placeholder="VD: Hà Nội"
              className="input-normal"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Tên quận/huyện</label>
            <input
              type="text"
              value={watch("pick.providerDistrictId") || ""}
              onChange={(e) => {
                const value = e.target.value
                // GHTK sử dụng name-based, nên providerDistrictId là tên
                setValue("pick.providerDistrictId", value)
              }}
              placeholder="VD: Quận 1"
              className="input-normal"
            />
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Địa chỉ lấy hàng đầy đủ</label>
          <input
            type="text"
            value={watch("pick.address") || ""}
            onChange={(e) => setValue("pick.address", e.target.value)}
            placeholder="GHTK sử dụng địa chỉ đầy đủ"
            className="input-normal"
          />
        </div>
      </div>
    </section>
  )
})

GHTKMappedAddressSection.displayName = "GHTKMappedAddressSection"

export default GHTKMappedAddressSection
