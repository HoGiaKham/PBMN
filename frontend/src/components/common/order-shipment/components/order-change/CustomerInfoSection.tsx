"use client"

import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import PhoneInput from "../../../form/PhoneInput"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"
import {
  GHNMappedAddressSection,
  GHTKMappedAddressSection,
  VTPMappedAddressSection,
} from "../address-sections"

/**
 * Section hiển thị và edit customer info + địa chỉ giao hàng
 * Gộp chung customer info và mapped address sections
 */
const CustomerInfoSection = memo(() => {
  const {
    register,
    watch,
    setValue,
    formState: { errors },
  } = useFormContext<OrderShipmentFormData>()
  const { selectedConfig } = useOrderShipmentContext()
  const customerPhone = watch("customer.phone")

  return (
    <>
      {/* Customer Info */}
      <section className="p-4 border-b border-line">
        <h6 className="mb-2 text-sm font-semibold text-slate-900">Thông tin người nhận hàng</h6>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Tên khách hàng *</label>
            <input
              type="text"
              {...register("customer.name")}
              placeholder="Nhập tên khách hàng"
              className={`input-normal ${errors.customer?.name ? "border-red-500" : ""}`}
            />
            {errors.customer?.name && (
              <p className="text-xs text-red-600">{errors.customer.name.message}</p>
            )}
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Số điện thoại *</label>
            <PhoneInput
              value={customerPhone}
              onChange={(value) => setValue("customer.phone", value)}
              placeholder="Số điện thoại"
            />
            {errors.customer?.phone && (
              <p className="text-xs text-red-600">{errors.customer.phone.message}</p>
            )}
          </div>
        </div>
      </section>

      {/* Mapped Address Section - Render dựa vào provider */}
      {selectedConfig?.provider === IntegrationProvider.GHN && <GHNMappedAddressSection />}
      {selectedConfig?.provider === IntegrationProvider.GHTK && <GHTKMappedAddressSection />}
      {selectedConfig?.provider === IntegrationProvider.VIETTEL_POST && <VTPMappedAddressSection />}
    </>
  )
})

CustomerInfoSection.displayName = "CustomerInfoSection"

export default CustomerInfoSection
