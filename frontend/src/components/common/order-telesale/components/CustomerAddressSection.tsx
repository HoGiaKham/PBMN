"use client"

import { memo } from "react"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import type { Control, FieldErrors } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"

interface CustomerAddressSectionProps {
  control: Control<OrderFormSchema>
  values: OrderFormSchema
  errors: FieldErrors<OrderFormSchema>
  provinces: Array<{ id: string; name: string }>
  districts: Array<{ id: string; name: string }>
  wards: Array<{ id: string; name: string }>
  isProvincesLoading: boolean
  isDistrictsLoading: boolean
  isWardsLoading: boolean
  onProvinceChange: (provinceId: string) => void
  onDistrictChange: (districtId: string) => void
  onWardChange: (wardId: string) => void
  onFieldChange: <K extends keyof OrderFormSchema>(field: K, value: OrderFormSchema[K]) => void
  disabled?: boolean
}

/**
 * Component hiển thị form địa chỉ khách hàng
 */
export const CustomerAddressSection = memo(
  ({
    control,
    values,
    errors,
    provinces,
    districts,
    wards,
    isProvincesLoading,
    isDistrictsLoading,
    isWardsLoading,
    onProvinceChange,
    onDistrictChange,
    onWardChange,
    onFieldChange,
    disabled = false,
  }: CustomerAddressSectionProps) => {
    return (
      <>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Địa chỉ chi tiết *</label>
          <input
            type="text"
            {...control.register("addressLine")}
            placeholder="Số nhà, tên đường..."
            className="input-normal"
            disabled={disabled}
          />
          {errors.addressLine && (
            <p className="text-xs text-red-600">{errors.addressLine.message}</p>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Quốc gia</label>
            <input
              type="text"
              value={values.country}
              onChange={(e) => onFieldChange("country", e.target.value)}
              placeholder="VN"
              className="input-normal"
              disabled={disabled}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Tỉnh / Thành phố *</label>
            <DefaultSelectDropdown
              options={provinces}
              value={values.provinceId || null}
              onChange={(opt) => onProvinceChange(opt?.id || "")}
              getLabel={(opt) => opt.name}
              getValue={(opt) => opt.id}
              placeholder={isProvincesLoading ? "Đang tải..." : "Chọn tỉnh/thành phố"}
              buttonClassName="input-normal"
              disabled={disabled || isProvincesLoading}
            />
            {errors.provinceId && (
              <p className="text-xs text-red-600">{errors.provinceId.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Quận / Huyện *</label>
            <DefaultSelectDropdown
              options={districts}
              value={values.districtId || null}
              onChange={(opt) => onDistrictChange(opt?.id || "")}
              getLabel={(opt) => opt.name}
              getValue={(opt) => opt.id}
              placeholder={
                !values.provinceId
                  ? "Chọn tỉnh trước"
                  : isDistrictsLoading
                    ? "Đang tải..."
                    : "Chọn quận/huyện"
              }
              buttonClassName="input-normal"
              disabled={disabled || !values.provinceId || isDistrictsLoading}
            />
            {errors.districtId && (
              <p className="text-xs text-red-600">{errors.districtId.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Phường / Xã *</label>
            <DefaultSelectDropdown
              options={wards}
              value={values.wardId || null}
              onChange={(opt) => onWardChange(opt?.id || "")}
              getLabel={(opt) => opt.name}
              getValue={(opt) => opt.id}
              placeholder={
                !values.districtId
                  ? "Chọn quận trước"
                  : isWardsLoading
                    ? "Đang tải..."
                    : "Chọn phường/xã"
              }
              buttonClassName="input-normal"
              disabled={disabled || !values.districtId || isWardsLoading}
            />
            {errors.wardId && <p className="text-xs text-red-600">{errors.wardId.message}</p>}
          </div>
        </div>
      </>
    )
  },
)

CustomerAddressSection.displayName = "CustomerAddressSection"

