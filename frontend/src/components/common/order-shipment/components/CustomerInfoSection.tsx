"use client"

import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../schemas/order-shipment.schema"
import PhoneInput from "../../form/PhoneInput"
  
/**
 * Section hiển thị và edit customer info
 */
const CustomerInfoSection = memo(() => {
  const { register, watch, setValue, formState: { errors } } = useFormContext<OrderShipmentFormData>()
  const customerPhone = watch("customer.phone")

  return (
    <section className="p-4 border-b border-line">
      <h6 className="mb-2 text-sm font-semibold text-slate-900">
        Thông tin khách hàng
      </h6>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Tên khách hàng *</label>
          <input
            type="text"
            {...register("customer.name")}
            placeholder="Nhập tên khách hàng"
            className="input-normal"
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
  )
})

CustomerInfoSection.displayName = "CustomerInfoSection"

export default CustomerInfoSection

