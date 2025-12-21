"use client"

import { memo } from "react"
import { useFormContext } from "react-hook-form"
import type { OrderShipmentFormData } from "../../schemas/order-shipment.schema"
import { useLocationData } from "@/components/common/order-telesale/hooks/useLocationData"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"

/**
 * Section hiển thị địa chỉ đơn hàng (readonly từ hệ thống nội bộ)
 */
const OrderAddressSection = memo(() => {
  const { watch } = useFormContext<OrderShipmentFormData>()
  const { orderProvinceId, orderDistrictId, orderWardId } = useOrderShipmentContext()

  const customerAddress = watch("customer.address")

  // Core addresses (readonly)
  const { provinces, districts, wards } = useLocationData({
    enabled: true,
    provinceId: orderProvinceId || undefined,
    districtId: orderDistrictId || undefined,
  })

  return (
    <section className="p-4 bg-slate-50 border-b border-line">
      <h6 className="mb-2 text-sm font-semibold text-slate-900">
        Địa chỉ đơn hàng{" "}
        <span className="text-xs font-normal text-slate-500">(Hệ thống nội bộ)</span>
      </h6>
      <div className="space-y-3">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Địa chỉ chi tiết</label>
          <input
            type="text"
            value={customerAddress}
            className="input-normal bg-slate-100 cursor-not-allowed"
            disabled
            readOnly
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Tỉnh/Thành phố</label>
            <DefaultSelectDropdown
              options={provinces}
              value={orderProvinceId || null}
              onChange={() => {}}
              getLabel={(opt) => opt.name}
              getValue={(opt) => opt.id}
              placeholder="Chưa có"
              buttonClassName="input-normal bg-slate-100 cursor-not-allowed"
              disabled
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Quận/Huyện</label>
            <DefaultSelectDropdown
              options={districts}
              value={orderDistrictId || null}
              onChange={() => {}}
              getLabel={(opt) => opt.name}
              getValue={(opt) => opt.id}
              placeholder="Chưa có"
              buttonClassName="input-normal bg-slate-100 cursor-not-allowed"
              disabled
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-600">Phường/Xã</label>
            <DefaultSelectDropdown
              options={wards}
              value={orderWardId || null}
              onChange={() => {}}
              getLabel={(opt) => opt.name}
              getValue={(opt) => opt.id}
              placeholder="Chưa có"
              buttonClassName="input-normal bg-slate-100 cursor-not-allowed"
              disabled
            />
          </div>
        </div>
      </div>
    </section>
  )
})

OrderAddressSection.displayName = "OrderAddressSection"

export default OrderAddressSection
