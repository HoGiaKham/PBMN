"use client"

import { memo } from "react"
import { useOrderShipmentContext } from "../context/OrderShipmentContext"

/**
 * Component hiển thị thông tin customer từ order (readonly)
 * Dùng để hiển thị thông tin khách hàng ban đầu từ order
 */
const CustomerDisplaySection = memo(() => {
  const { order } = useOrderShipmentContext()

  if (!order) return null

  const customerName = order.customer?.name || "Chưa có tên"
  const customerPhone = order.customerPhone || "Chưa có SĐT"

  return (
    <section className="p-4 bg-blue-50/50 border-b border-line">
      <h6 className="mb-2 text-sm font-semibold text-slate-900">
        Thông tin khách hàng <span className="text-xs font-normal text-slate-500">(Từ đơn hàng)</span>
      </h6>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Tên khách hàng</label>
          <input
            type="text"
            value={customerName}
            className="input-normal bg-white cursor-not-allowed"
            disabled
            readOnly
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-600">Số điện thoại</label>
          <input
            type="text"
            value={customerPhone}
            className="input-normal bg-white cursor-not-allowed"
            disabled
            readOnly
          />
        </div>
      </div>
    </section>
  )
})

CustomerDisplaySection.displayName = "CustomerDisplaySection"

export default CustomerDisplaySection

