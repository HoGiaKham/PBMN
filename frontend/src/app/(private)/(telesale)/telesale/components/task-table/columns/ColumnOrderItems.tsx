import React from "react"
import clsx from "clsx"
import { formatViCurrency } from "@/lib/server"

interface OrderItem {
  id?: string
  title?: string
  isGift?: boolean
  quantity?: number
  total?: number
  variant?: {
    id: string
    name: string | null
  } | null
}

interface ColumnOrderItemsProps {
  items?: OrderItem[] | null
}

function ColumnOrderItems({ items }: ColumnOrderItemsProps) {
  return (
    <td className="px-2 py-2 border-b border-line align-top">
      {items && items.length > 0 ? (
        <div className="max-h-[200px] overflow-y-auto custom-scrollbar">
          <div className="grid grid-cols-[1fr_60px_130px] gap-0 text-[0.7rem] border border-slate-300 rounded">
            {items.map((item, index) => {
              const itemsLength = items.length
              const isLastRow = index === itemsLength - 1
              return (
                <React.Fragment key={item.id || index}>
                  <div
                    className={clsx(
                      "text-slate-800 truncate px-2 py-1.5 border-r border-b border-slate-300",
                      isLastRow && "border-b-0",
                    )}
                    title={item.title}
                  >
                    {item.title} {item.variant?.name ? `${item.variant.name}` : ""}{" "}
                    {item.isGift ? "(Tặng)" : ""}
                  </div>
                  <div
                    className={clsx(
                      "text-slate-700 text-center px-1 py-1.5 border-r border-b border-slate-300",
                      isLastRow && "border-b-0",
                    )}
                  >
                    {item.quantity}
                  </div>
                  <div
                    className={clsx(
                      "text-slate-800 font-semibold text-right px-2 py-1.5 border-b border-slate-300",
                      isLastRow && "border-b-0",
                    )}
                  >
                    {formatViCurrency(item.total ?? 0)}
                  </div>
                </React.Fragment>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="text-xs text-slate-400 italic">Không có sản phẩm</div>
      )}
    </td>
  )
}

export default React.memo(ColumnOrderItems)
