"use client"

import type { Order } from "@/features/orders"
import { ORDER_STATUS_CONFIG } from "@/lib/shared/enums/order-status-config"
import { formatMessageTime, formatViCurrency } from "@/lib/server"
import clsx from "clsx"
import { memo, useState } from "react"
import { MiniPresence } from "@/components/common/animations"
import Badge from "@/components/common/Badge"
import {
  LuMapPin,
  LuPackage,
  LuPhone,
  LuSend,
  LuUser,
} from "react-icons/lu"

interface ConversationOrdersListProps {
  orders: Order[]
  loading: boolean
  onSendReceipt?: (order: Order) => void
}

const OrderItem = memo(
  ({
    order,
    onSendReceipt,
  }: {
    order: Order
    onSendReceipt?: (order: Order) => void
  }) => {
    const [isExpanded, setIsExpanded] = useState(false)

    const statusConfig = ORDER_STATUS_CONFIG[order.orderStatus]

    // Map badgeColor từ bg-{color}-100 text-{color}-700 sang pattern Badge
    const getBadgeClasses = (badgeColor?: string) => {
      if (!badgeColor) return "bg-slate-50 text-slate-700 ring-1 ring-slate-200"

      // Extract color từ badgeColor (ví dụ: "bg-blue-100 text-blue-700" -> "blue")
      const colorMatch = badgeColor.match(/bg-(\w+)-100/)
      if (!colorMatch) return "bg-slate-50 text-slate-700 ring-1 ring-slate-200"

      const color = colorMatch[1]
      return `bg-${color}-50 text-${color}-700 ring-1 ring-${color}-200`
    }

    return (
      <div className={clsx("relative rounded-md overflow-hidden border", statusConfig.borderColor)}>
        {/* Header - Colored by status */}
        <div
          className={clsx(
            "px-4 py-2.5 cursor-pointer transition-all",
            statusConfig.headerColor,
            isExpanded && "rounded-b-none",
          )}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {/* Order Number & Expand Indicator */}
              <div className="flex items-center flex-1">
                <span className="text-sm font-semibold text-white">#{order.orderNumber}</span>
              </div>
              <Badge colorClasses={getBadgeClasses(statusConfig?.badgeColor)}>
                {statusConfig?.label || order.orderStatus}
              </Badge>
            </div>
            {/* Action Buttons */}
            <div className="flex items-center gap-4">
              {/* Send Confirmed */}
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation()
                  onSendReceipt?.(order)
                }}
                className="outline-none text-white transition-colors"
                title="Gửi xác nhận"
              >
                <LuSend className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Expanded Content - White Background with Animation */}
        <MiniPresence isOpen={isExpanded}>
          {({ state, onTransitionEnd }) => (
            <div
              onTransitionEnd={onTransitionEnd}
              className={clsx(
                "presence-fade overflow-hidden",
                state === "enter" && "presence-fade--enter",
                state === "exit" && "presence-fade--exit",
              )}
              style={{
                maxHeight: state === "enter" ? "1000px" : "0",
                opacity: state === "enter" ? 1 : 0,
                transition:
                  "max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease-in-out",
              }}
            >
              <div className="p-3 bg-white space-y-3">
                {/* Customer Info */}
                <div className="space-y-2 pb-2 border-b border-line border-dashed">
                  <div className="flex items-center gap-3">
                    <LuUser className="w-4 h-4 text-slate-600" />
                    <span className="text-[0.875rem] font-medium text-slate-900">
                      {order.customer?.name}
                    </span>
                  </div>
                  {(order.customerPhone ||
                    (order.customer?.phones && order.customer.phones.length > 0)) && (
                      <div className="flex items-center gap-3">
                        <LuPhone className="w-4 h-4 text-slate-600" />
                        <span className="text-[0.875rem] font-medium text-slate-900">
                          {order.customerPhone ||
                            order.customer?.phones?.[0]?.international ||
                            order.customer?.phones?.[0]?.national}
                        </span>
                      </div>
                    )}
                  {order.shippingAddress && (
                    <div className="flex items-start gap-3">
                      <LuMapPin className="w-4 h-4 text-slate-600" />
                      <span className="text-[0.875rem] font-medium text-slate-900">
                        {[
                          order.shippingAddress.address,
                          order.shippingAddress.city,
                          order.shippingAddress.state,
                          order.shippingAddress.country,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </div>
                  )}
                </div>

                {/* Order Items */}
                {order.items && order.items.length > 0 && (
                  <div className="space-y-3 pb-2 border-b border-line border-dashed">
                    <div className="text-[0.85rem] font-semibold text-slate-700 mb-1">
                      Sản phẩm:
                    </div>
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-[0.85rem]">
                        <div className="flex-1">
                          <div className="font-medium text-slate-700">{item.title}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-slate-600">x{item.quantity}</div>
                          <div className="font-medium text-slate-700">
                            {formatViCurrency(item.total)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Payment Info */}
                <div className="space-y-2">
                  <div className="flex justify-between text-[0.85rem]">
                    <span className="text-slate-500">Tổng SP:</span>
                    <span className="font-medium">{formatViCurrency(order.subtotal)}</span>
                  </div>

                  <div className="flex justify-between text-[0.85rem]">
                    <span className="text-slate-500">Giảm giá:</span>
                    <span className="text-red-600">-{formatViCurrency(order.discount)}</span>
                  </div>

                  <div className="flex justify-between text-[0.85rem]">
                    <span className="text-slate-500">Phí ship:</span>
                    <span>{formatViCurrency(order.shippingFee)}</span>
                  </div>

                  <div className="flex justify-between text-[0.85rem] pt-2 mt-4 border-t border-line border-dashed">
                    <span className="font-semibold">Thành tiền:</span>
                    <span className="font-bold text-blue-700">
                      {formatViCurrency(order.totalAmount)}
                    </span>
                  </div>
                </div>

                {order.notes && (
                  <div className="p-2 bg-amber-50 border border-amber-100 rounded text-[0.825rem] text-slate-600">
                    <span className="font-medium">Ghi chú: </span>
                    {order.notes}
                  </div>
                )}

                {order.customerNote && (
                  <div className="p-2 bg-blue-50 border border-blue-100 rounded text-[0.825rem] text-slate-600">
                    <span className="font-medium">Ghi chú khách hàng: </span>
                    {order.customerNote}
                  </div>
                )}
              </div>

              <div className="text-[0.75rem] text-slate-500 p-3 border-t border-line space-y-1">
                <div>
                  Cập nhật lần cuối bởi{" "}
                  <span className="font-medium text-slate-700">
                    {order.updater?.fullName || order.creator?.fullName || "N/A"}
                  </span>{" "}
                  tại{" "}
                  <span className="font-medium text-slate-700">
                    {formatMessageTime(order.updatedAt)}
                  </span>
                </div>
                <div>
                  Tạo bởi{" "}
                  <span className="font-medium text-slate-700">
                    {order.creator?.fullName || "N/A"}
                  </span>{" "}
                  tại{" "}
                  <span className="font-medium text-slate-700">
                    {formatMessageTime(order.createdAt)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </MiniPresence>
      </div>
    )
  },
)

OrderItem.displayName = "OrderItem"

const ConversationOrdersList = memo(
  ({
    orders,
    loading,
    onSendReceipt,
  }: ConversationOrdersListProps) => {
    if (loading) {
      return (
        <div className="p-4">
          <p className="text-[0.85rem] text-slate-400">Đang tải...</p>
        </div>
      )
    }

    if (orders.length === 0) {
      return (
        <div className="text-center py-8">
          <LuPackage className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <p className="text-[0.85rem] text-slate-400 font-semibold">Chưa có đơn hàng</p>
        </div>
      )
    }

    return (
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2 mb-3">
          <h5 className="text-[0.85rem] font-semibold">Đơn hàng ({orders.length})</h5>
        </div>
        {orders.map((order) => (
          <OrderItem
            key={order.id}
            order={order}
            onSendReceipt={onSendReceipt}
          />
        ))}
      </div>
    )
  },
)

ConversationOrdersList.displayName = "ConversationOrdersList"

export default ConversationOrdersList
