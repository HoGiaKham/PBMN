import React from "react"
import { ORDER_STATUS_CONFIG } from "@/features/orders"
import type { OrderStatus } from "@/lib/shared/enums/order.enums"

interface ColumnOrderStatusProps {
  orderStatus?: OrderStatus | null
}

function ColumnOrderStatus({ orderStatus }: ColumnOrderStatusProps) {
  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {orderStatus ? (
        <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
          {ORDER_STATUS_CONFIG[orderStatus as keyof typeof ORDER_STATUS_CONFIG]?.label}
        </span>
      ) : (
        <span className="text-xs text-slate-400">-</span>
      )}
    </td>
  )
}

export default React.memo(ColumnOrderStatus)

