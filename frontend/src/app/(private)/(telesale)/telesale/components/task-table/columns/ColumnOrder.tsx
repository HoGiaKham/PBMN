import React from "react"
import type { TelesalesTask } from "@/features/telesales/types"
import { ORDER_STATUS_CONFIG } from "@/features/orders"
import clsx from "clsx"

interface ColumnOrderProps {
  task: TelesalesTask
  onOpenOrderModal: (task: TelesalesTask) => void
  disabled?: boolean
}

function ColumnOrder({ task, onOpenOrderModal, disabled = false }: ColumnOrderProps) {
  const hasOrder = !!task.orderId && !!task.order
  const orderNumber = task.order?.orderNumber
  const orderCode = orderNumber ? `#${orderNumber}` : undefined
  const sourceCode = task.flow?.sourceCode

  // Nối chuỗi sourceCode với orderCode nếu có cả 2
  const displayText =
    sourceCode && orderCode ? `${sourceCode}${orderCode}` : orderCode || sourceCode || undefined

  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {hasOrder && orderCode ? (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => onOpenOrderModal(task)}
          className="outline-none text-[0.8rem] text-slate-800 flex flex-col items-center justify-center gap-3 min-w-max w-full hover:text-primary transition-colors"
          title={disabled ? "Xem đơn hàng (chế độ chỉ đọc)" : "Chỉnh sửa đơn hàng"}
        >
          <span className="text-xs">{displayText}</span>
          {task.order?.orderStatus ? (
            <span
              className={clsx(
                "inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold",
                ORDER_STATUS_CONFIG[task.order?.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
                  ?.color,
                ORDER_STATUS_CONFIG[task.order?.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
                  ?.badgeColor,
              )}
            >
              {
                ORDER_STATUS_CONFIG[task.order?.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
                  ?.label
              }
            </span>
          ) : (
            <span className="text-xs text-slate-400">-</span>
          )}
        </button>
      ) : (
        <button
          type="button"
          tabIndex={-1}
          onClick={() => onOpenOrderModal(task)}
          disabled={disabled}
          className={
            disabled
              ? "outline-none px-3 py-1 rounded-sm text-[0.725rem] font-semibold bg-gray-300 text-gray-500 min-w-max w-full cursor-not-allowed"
              : "outline-none px-3 py-1 rounded-sm text-[0.725rem] font-semibold bg-primary text-white min-w-max w-full hover:text-primary-dark transition-colors"
          }
        >
          Tạo đơn hàng
        </button>
      )}
    </td>
  )
}

export default React.memo(ColumnOrder)
