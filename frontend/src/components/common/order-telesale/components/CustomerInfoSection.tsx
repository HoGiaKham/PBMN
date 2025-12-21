"use client"

import { memo } from "react"
import { LuPlus as Plus, LuSearch as Search } from "react-icons/lu"
import clsx from "clsx"
import PhoneInput from "@/components/common/form/PhoneInput"
import type { Control, FieldErrors } from "react-hook-form"
import type { OrderFormSchema } from "../schemas/order-form.schema"
import { CustomerAddressSection } from "./CustomerAddressSection"

interface CustomerInfoSectionProps {
  control: Control<OrderFormSchema>
  values: OrderFormSchema
  errors: FieldErrors<OrderFormSchema>
  availablePhones: string[]
  isLookingUpCustomer: boolean
  lookupCustomers: Array<{ id: string; name?: string; phones?: any[] }>
  showCustomerSelector: boolean
  selectedCustomerId: string | null
  onSelectCustomer: (customer: { id: string; name?: string; phones?: any[] } | null) => void
  onManualLookup?: () => void
  onFieldChange: <K extends keyof OrderFormSchema>(field: K, value: OrderFormSchema[K]) => void
  disabled?: boolean
  // Address props
  provinces: Array<{ id: string; name: string }>
  districts: Array<{ id: string; name: string }>
  wards: Array<{ id: string; name: string }>
  isProvincesLoading: boolean
  isDistrictsLoading: boolean
  isWardsLoading: boolean
  onProvinceChange: (provinceId: string) => void
  onDistrictChange: (districtId: string) => void
  onWardChange: (wardId: string) => void
}

/**
 * Component hiển thị thông tin khách hàng và địa chỉ
 */
export const CustomerInfoSection = memo(
  ({
    control,
    values,
    errors,
    availablePhones,
    isLookingUpCustomer,
    lookupCustomers,
    showCustomerSelector,
    selectedCustomerId,
    onSelectCustomer,
    onManualLookup,
    onFieldChange,
    disabled = false,
    provinces,
    districts,
    wards,
    isProvincesLoading,
    isDistrictsLoading,
    isWardsLoading,
    onProvinceChange,
    onDistrictChange,
    onWardChange,
  }: CustomerInfoSectionProps) => {
    return (
      <section className="flex flex-col">
        <header className="flex items-center justify-between border-b border-line px-4 py-3">
          <div>
            <p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
              Khách hàng
            </p>
            <h5 className="text-[0.8rem] font-semibold text-slate-900">
              Thông tin liên hệ & địa chỉ
            </h5>
          </div>
        </header>
        <div className="p-4 space-y-4">
          {/* Customer Selector */}
          {isLookingUpCustomer && (
            <div className="space-y-2">
              <div className="h-4 w-40 bg-slate-200 rounded animate-pulse" />
              <div className="space-y-2">
                <div className="h-16 bg-slate-200 rounded-df animate-pulse" />
                <div className="h-10 bg-slate-200 rounded-df animate-pulse" />
              </div>
            </div>
          )}
          {!isLookingUpCustomer && showCustomerSelector && (
            <div className="space-y-1.5">
              {lookupCustomers.length > 0 && (
                <>
                  <label className="text-xs font-semibold text-slate-600">
                    Khách hàng tìm thấy ({lookupCustomers.length})
                  </label>
                  <div className="space-y-2">
                    {lookupCustomers.map((customer, index) => (
                      <button
                        key={customer.id}
                        type="button"
                        onClick={() => onSelectCustomer(customer)}
                        disabled={disabled}
                        className={clsx(
                          "w-full p-3 text-left transition-colors flex items-center gap-3",
                          disabled ? "opacity-50 cursor-not-allowed" : "hover:bg-slate-50",
                          selectedCustomerId === customer.id &&
                            "bg-primary/5 border-l-2 border-l-primary",
                        )}
                      >
                        <div className="shrink-0 w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center">
                          <span className="text-xs font-semibold text-slate-600">{index + 1}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {customer.name || "Không có tên"}
                          </div>
                          {customer.phones && customer.phones.length > 0 && (
                            <div className="text-xs text-slate-500 mt-0.5 truncate">
                              {customer.phones.map((p: any, idx: number) => (
                                <span key={idx}>
                                  {p.national || p.international}
                                  {idx < customer.phones!.length - 1 && ", "}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        {selectedCustomerId === customer.id && (
                          <div className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                            <div className="w-2 h-2 rounded-full bg-white" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Luôn hiển thị option "Tạo mới" */}
              <button
                type="button"
                onClick={() => onSelectCustomer(null)}
                disabled={disabled}
                className={clsx(
                  "w-full text-left p-2 py-3 rounded border transition-colors flex items-center gap-2",
                  disabled
                    ? "opacity-50 cursor-not-allowed"
                    : selectedCustomerId === null
                      ? "border-primary bg-primary/5 border-solid"
                      : "border-dashed border-line hover:border-primary/50 hover:bg-slate-50",
                )}
              >
                <Plus className="w-3 h-3 text-slate-500 shrink-0" />
                <span className="text-xs font-semibold text-slate-600 flex-1">
                  Tạo khách hàng mới
                </span>
                {selectedCustomerId === null && (
                  <div className="shrink-0 w-5 h-5 rounded-full bg-primary flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-white" />
                  </div>
                )}
              </button>
            </div>
          )}

          {/* Customer Fields */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Tên khách hàng *</label>
              <input
                type="text"
                value={values.name}
                onChange={(e) => onFieldChange("name", e.target.value)}
                placeholder="Nhập tên khách hàng"
                className="input-normal"
                disabled={disabled}
              />
              {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Số điện thoại *</label>
              <div className="flex gap-2">
                <div className="flex-1">
                  <PhoneInput
                    value={values.phone}
                    onChange={(value) => onFieldChange("phone", value)}
                    phoneNumbers={availablePhones}
                    placeholder="Số điện thoại"
                    disabled={disabled}
                  />
                </div>
                {onManualLookup && !disabled && (
                  <button
                    type="button"
                    onClick={onManualLookup}
                    disabled={
                      isLookingUpCustomer ||
                      !values.phone?.trim() ||
                      values.phone.trim().length < 10
                    }
                    className={clsx(
                      "px-3 py-2 rounded-df border border-line text-xs font-medium transition-colors flex items-center gap-1.5",
                      isLookingUpCustomer ||
                        !values.phone?.trim() ||
                        values.phone.trim().length < 10
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                        : "bg-white text-slate-700 hover:bg-slate-50 hover:border-primary",
                    )}
                    title="Tìm kiếm khách hàng theo số điện thoại"
                  >
                    <Search size={14} className={clsx(isLookingUpCustomer && "animate-spin")} />
                  </button>
                )}
              </div>
              {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
            </div>
          </div>

          {/* Address Section */}
          <CustomerAddressSection
            control={control}
            values={values}
            errors={errors}
            provinces={provinces}
            districts={districts}
            wards={wards}
            isProvincesLoading={isProvincesLoading}
            isDistrictsLoading={isDistrictsLoading}
            isWardsLoading={isWardsLoading}
            onProvinceChange={onProvinceChange}
            onDistrictChange={onDistrictChange}
            onWardChange={onWardChange}
            onFieldChange={onFieldChange}
            disabled={disabled}
          />

          {/* Notes */}
          <div className="border-t border-line pt-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Ghi chú nội bộ</label>
              <textarea
                value={values.notes}
                onChange={(e) => onFieldChange("notes", e.target.value)}
                placeholder="Nhập ghi chú nội bộ..."
                className="w-full input-normal min-h-[100px]"
                disabled={disabled}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-600">Ghi chú cho khách</label>
              <textarea
                value={values.customerNote}
                onChange={(e) => onFieldChange("customerNote", e.target.value)}
                placeholder="Thông tin gửi khách hàng..."
                className="w-full input-normal min-h-[100px]"
                disabled={disabled}
              />
            </div>
          </div>
        </div>
      </section>
    )
  },
)

CustomerInfoSection.displayName = "CustomerInfoSection"

