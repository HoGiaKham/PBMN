import React from "react"
import type { TelesalesTask } from "@/features/telesales/types"

interface ColumnOrderProps {
  task: TelesalesTask
  onOpenOrderModal: (task: TelesalesTask) => void
}

function ColumnOrder({ task, onOpenOrderModal }: ColumnOrderProps) {
  const hasOrder = !!task.orderId && !!task.order
  const orderNumber = task.order?.orderNumber
  const orderCode = orderNumber ? `#${orderNumber}` : undefined

  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {hasOrder || orderCode ? (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => onOpenOrderModal(task)}
          className="outline-none text-[0.8rem] text-slate-800 flex items-center justify-center min-w-max w-full hover:text-primary transition-colors"
          title="Chỉnh sửa đơn hàng"
        >
          {orderCode}
        </button>
      ) : (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => onOpenOrderModal(task)}
          className="outline-none px-3 py-1 rounded-sm text-[0.725rem] font-semibold bg-primary text-white min-w-max w-full hover:text-primary-dark transition-colors"
        >
          Tạo đơn hàng
        </button>
      )}
    </td>
  )
}

export default React.memo(ColumnOrder)

