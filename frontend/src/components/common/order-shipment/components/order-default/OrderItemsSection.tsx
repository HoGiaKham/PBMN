"use client"

import { memo } from "react"
import { formatViCurrency } from "@/lib/server"
import { useOrderShipmentContext } from "../../context/OrderShipmentContext"

/**
 * Component hiển thị OrderItems (readonly) - Sản phẩm trong đơn hàng gốc
 * Hiển thị đơn giản: tên, số lượng, tổng tiền
 * Component bên trái
 */
const OrderItemsSection = memo(() => {
  const { orderItems } = useOrderShipmentContext()

  if (!orderItems || orderItems.length === 0) {
    return (
      <section className="border-b border-line p-4">
        <h6 className="text-sm font-semibold text-slate-900 mb-3">Sản phẩm trong đơn hàng</h6>
        <div className="text-center py-8 text-slate-500 text-sm">Đơn hàng chưa có sản phẩm</div>
      </section>
    )
  }

  return (
    <section className="border-b border-line p-4">
      <h6 className="text-sm font-semibold text-slate-900 mb-3">Sản phẩm trong đơn hàng</h6>
      <div className="overflow-x-auto">
        <table className="w-full text-sm border border-line">
          <thead>
            <tr className="border-b border-line bg-slate-50">
              <th className="text-left py-2 px-3 font-semibold text-slate-700 text-xs">Sản phẩm</th>
              <th className="text-right py-2 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap">
                Số lượng
              </th>
              <th className="text-right py-2 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap">
                Chiết khấu
              </th>
              <th className="text-right py-2 px-3 font-semibold text-slate-700 text-xs whitespace-nowrap">
                Tổng tiền
              </th>
            </tr>
          </thead>
          <tbody>
            {orderItems.map((item) => (
              <tr key={item.id} className="border-b border-line hover:bg-slate-50">
                <td className="py-2 px-3">
                  <div className="text-xs font-medium text-slate-900">
                    {item.subtitle ? `${item.title} - ${item.subtitle}` : item.title}{" "}
                    {item.isGift ? "(Hàng tặng)" : ""}
                  </div>
                </td>
                <td className="py-2 px-3 text-right text-xs text-slate-700">
                  {item.quantity}
                </td>
                <td className="py-2 px-3 text-right text-xs text-slate-700">
                  {formatViCurrency(item.discount || 0)}
                </td>
                <td className="py-2 px-3 text-right text-xs font-medium text-slate-900">
                  {formatViCurrency(item.total || item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
})

OrderItemsSection.displayName = "OrderItemsSection"

export default OrderItemsSection
