"use client"

import { memo, useMemo } from "react"
import type { OrderShipmentItem } from "@/features/orders"
import { formatViCurrency } from "@/lib/server"

interface OrderShipmentItemsSectionProps {
  items: OrderShipmentItem[]
}

/**
 * Component hiển thị OrderShipmentItems (read-only)
 * Component bên phải
 */
const OrderShipmentItemsSection = memo(({ items }: OrderShipmentItemsSectionProps) => {
  const totalQuantity = useMemo(() => {
    return items.reduce((sum, item) => sum + (item.quantity || 0), 0)
  }, [items])

  const totalAmount = useMemo(() => {
    return items.reduce((sum, item) => {
      const price = Number(item.price) || 0
      const quantity = Number(item.quantity) || 0
      return sum + price * quantity
    }, 0)
  }, [items])

  if (items.length === 0) {
    return (
      <section className="border-b border-line">
        <div className="flex flex-col">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 shrink-0">
            <div>
              <p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
                Kiện hàng
              </p>
              <h5 className="text-[0.8rem] font-semibold text-slate-900">
                Kiện hàng trong vận đơn
              </h5>
            </div>
          </header>
          <div className="p-4">
            <div className="text-center py-8 text-slate-500 text-sm border border-dashed border-line rounded">
              <p>Chưa có kiện hàng nào</p>
            </div>
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="border-b border-line">
      <div className="flex flex-col">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3 shrink-0">
          <div>
            <p className="text-[0.775rem] uppercase tracking-wide text-primary font-semibold">
              Kiện hàng
            </p>
            <h5 className="text-[0.8rem] font-semibold text-slate-900">
              Kiện hàng trong vận đơn ({items.length})
            </h5>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-xs border border-line rounded-lg overflow-hidden">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="pl-4 pr-1 py-2 text-left font-semibold">Sản phẩm</th>
                  <th className="px-1 py-2 text-right font-semibold whitespace-nowrap">Đơn giá</th>
                  <th className="px-1 py-2 text-right font-semibold whitespace-nowrap">SL</th>
                  <th className="px-1 py-2 text-right font-semibold whitespace-nowrap">Nặng (g)</th>
                  <th className="px-1 py-2 text-right font-semibold whitespace-nowrap">Dài</th>
                  <th className="px-1 py-2 text-right font-semibold whitespace-nowrap">Rộng</th>
                  <th className="px-1 py-2 text-right font-semibold whitespace-nowrap">Cao</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="group border-t border-line even:bg-slate-50/40 text-slate-800"
                  >
                    {/* Product Name */}
                    <td className="pl-3 pr-1 py-2">
                      <div className="w-full min-w-[300px] text-xs font-medium text-slate-900">
                        {item.subtitle ? `${item.title} - ${item.subtitle}` : item.title}
                      </div>
                    </td>

                    {/* Price */}
                    <td className="px-1 py-2 text-right">
                      <div className="w-full text-right text-xs">
                        {formatViCurrency(item.price || 0)}
                      </div>
                    </td>

                    {/* Quantity */}
                    <td className="px-1 py-2 text-right text-xs">{item.quantity || 0}</td>

                    {/* Weight */}
                    <td className="px-1 py-2 text-right text-xs">{item.weight || 0}</td>

                    {/* Length */}
                    <td className="px-1 py-2 text-right text-xs">{item.length || 0}</td>

                    {/* Width */}
                    <td className="px-1 py-2 text-right text-xs">{item.width || 0}</td>

                    {/* Height */}
                    <td className="px-1 py-2 text-right text-xs">{item.height || 0}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 border-t border-line">
                  <td
                    colSpan={2}
                    className="px-1 py-2 text-right text-xs font-semibold text-slate-700"
                  >
                    Tổng:
                  </td>
                  <td className="px-1 py-2 text-right text-xs font-semibold text-slate-900">
                    {totalQuantity}
                  </td>
                  <td colSpan={4} className="px-1 py-2 text-xs font-semibold text-slate-900">
                    <div className="flex items-center justify-end w-full">
                      <div className="max-w-[250px] truncate">{formatViCurrency(totalAmount)}</div>
                    </div>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
})

OrderShipmentItemsSection.displayName = "OrderShipmentItemsSection"

export default OrderShipmentItemsSection
