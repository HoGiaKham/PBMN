"use client"

import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

/**
 * GHN Mapped Address Section
 * Map địa chỉ sang GHN provider IDs
 */
const GHNMappedAddressSection = memo(() => {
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
      <h6 className="text-sm font-semibold text-slate-900">Địa chỉ giao hàng (Giao hàng nhanh)</h6>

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
        {errors.customer?.address && (
          <p className="text-xs text-red-600">{errors.customer.address.message}</p>
        )}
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

      {/* Pick Address (Địa chỉ lấy hàng) */}
      <div className="mt-4 pt-4 border-t border-slate-200">
        <h6 className="text-sm font-semibold text-slate-900 mb-3">
          Địa chỉ lấy hàng (Giao hàng nhanh)
        </h6>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Tên kho/shop</label>
            <input
              type="text"
              value={watch("pick.name") || ""}
              onChange={(e) => setValue("pick.name", e.target.value)}
              placeholder="Kho mặc định"
              className="input-normal"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
            <input
              type="text"
              value={watch("pick.phone") || ""}
              onChange={(e) => setValue("pick.phone", e.target.value)}
              placeholder="0123456789"
              className="input-normal"
            />
          </div>
        </div>

        <div className="mt-3 space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Địa chỉ lấy hàng</label>
          <input
            type="text"
            value={watch("pick.address") || ""}
            onChange={(e) => setValue("pick.address", e.target.value)}
            placeholder="Địa chỉ kho"
            className="input-normal"
          />
        </div>

        {/* Hiển thị giá trị hiện tại của pick */}
        {/* {pickData.providerProvinceId ? 'Có tỉnh/TP' : 'Không có tỉnh/TP'}
				{pickData.providerDistrictId ? 'Có quận/huyện' : 'Không có quận/huyện'}
				{pickData.providerWardId ? 'Có phường/xã' : 'Không có phường/xã'} */}

        {/* Pick Address Selection - Tạm comment, chỉ dùng text input */}
        {/* <div className="mt-3 grid grid-cols-3 gap-3">
					<div className="space-y-1.5">
						<label className="text-xs font-semibold text-slate-600">Tỉnh/TP (lấy hàng)</label>
						{loadingMappings ? (
							<div className="h-10 bg-slate-200 rounded animate-pulse" />
						) : (
							<DefaultSelectDropdown
								options={mappedProvinces}
								value={watch("pick.province") || null}
								onChange={(opt) => setValue("pick.province", opt?.providerAddressId || "")}
								getLabel={(opt) => opt.providerAddressName}
								getValue={(opt) => opt.providerAddressId}
								placeholder="Chọn tỉnh/TP"
								buttonClassName="input-normal"
								allowClear
							/>
						)}
					</div>

					<div className="space-y-1.5">
						<label className="text-xs font-semibold text-slate-600">Quận/Huyện (lấy hàng)</label>
						{loadingMappings ? (
							<div className="h-10 bg-slate-200 rounded animate-pulse" />
						) : (
							<DefaultSelectDropdown
								options={mappedDistricts}
								value={watch("pick.district") || null}
								onChange={(opt) => setValue("pick.district", opt?.providerAddressId || "")}
								getLabel={(opt) => opt.providerAddressName}
								getValue={(opt) => opt.providerAddressId}
								placeholder="Chọn quận/huyện"
								buttonClassName="input-normal"
								allowClear
							/>
						)}
					</div>

					<div className="space-y-1.5">
						<label className="text-xs font-semibold text-slate-600">Phường/Xã (lấy hàng)</label>
						{loadingMappings ? (
							<div className="h-10 bg-slate-200 rounded animate-pulse" />
						) : (
							<DefaultSelectDropdown
								options={mappedWards}
								value={watch("pick.ward") || null}
								onChange={(opt) => setValue("pick.ward", opt?.providerAddressId || "")}
								getLabel={(opt) => opt.providerAddressName}
								getValue={(opt) => opt.providerAddressId}
								placeholder="Chọn phường/xã"
								buttonClassName="input-normal"
								allowClear
							/>
						)}
					</div>
				</div> */}
      </div>
    </section>
  )
})

GHNMappedAddressSection.displayName = "GHNMappedAddressSection"

export default GHNMappedAddressSection
