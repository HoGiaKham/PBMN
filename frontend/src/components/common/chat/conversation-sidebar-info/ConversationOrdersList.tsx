"use client"

import type { Order, OrderStatus } from "@/features/orders"
import { ORDER_STATUS_CONFIG } from "@/lib/shared/enums/order-status-config"
import { formatMessageTime, formatViCurrency } from "@/lib/server"
import clsx from "clsx"
import { memo, useCallback, useEffect, useRef, useState } from "react"
import { MiniPresence } from "@/components/common/animations"
import { FaEdit } from "react-icons/fa"
import {
  LuCheck,
  LuChevronDown,
  LuMapPin,
  LuPackage,
  LuPhone,
  LuSend,
  LuUser,
  LuX,
} from "react-icons/lu"

interface ConversationOrdersListProps {
  orders: Order[]
  loading: boolean
  onSendReceipt?: (order: Order) => void
  onUpdateStatus?: (orderId: string, status: OrderStatus) => void
  onDelete?: (orderId: string) => void
  onEdit?: (order: Order) => void
}

const OrderItem = memo(
  ({
    order,
    onSendReceipt,
    onUpdateStatus,
    onDelete,
    onEdit,
  }: {
    order: Order
    onSendReceipt?: (order: Order) => void
    onUpdateStatus?: (orderId: string, status: OrderStatus) => void
    onDelete?: (orderId: string) => void
    onEdit?: (order: Order) => void
  }) => {
    const [isExpanded, setIsExpanded] = useState(false)
    const [showStatusMenu, setShowStatusMenu] = useState(false)
    const statusMenuRef = useRef<HTMLDivElement>(null)

    const statusConfig = ORDER_STATUS_CONFIG[order.orderStatus]

    // Close status menu when clicking outside
    useEffect(() => {
      const handleClickOutside = (event: MouseEvent) => {
        if (statusMenuRef.current && !statusMenuRef.current.contains(event.target as Node)) {
          setShowStatusMenu(false)
        }
      }

      if (showStatusMenu) {
        document.addEventListener("mousedown", handleClickOutside)
        return () => document.removeEventListener("mousedown", handleClickOutside)
      }
    }, [showStatusMenu])

    const handleStatusChange = useCallback(
      (newStatus: OrderStatus) => {
        if (newStatus !== order.orderStatus) {
          onUpdateStatus?.(order.id, newStatus)
        }
        setShowStatusMenu(false)
      },
      [order.id, order.orderStatus, onUpdateStatus],
    )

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
            {/* Order Number & Expand Indicator */}
            <div className="flex items-center flex-1">
              <span className="text-sm font-semibold text-white">#{order.orderNumber}</span>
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

              {/* Edit Order */}
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation()
                  onEdit?.(order)
                }}
                className="outline-none text-white transition-colors"
              >
                <FaEdit className="w-4 h-4" />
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
              {/* Current Status Display & Actions */}
              <div className="flex items-center justify-between bg-slate-50 p-3 border-b border-line">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      setShowStatusMenu(!showStatusMenu)
                    }}
                    className={`text-[0.85rem]  font-medium ${statusConfig.badgeColor} hover:opacity-80 transition-opacity cursor-pointer flex items-center gap-1`}
                    title="Click để thay đổi trạng thái"
                  >
                    {statusConfig.label}
                    <LuChevronDown className="w-3 h-3" />
                  </button>
                </div>
                <div className="flex items-center gap-2 relative">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      onDelete?.(order.id)
                    }}
                    className="p-1 hover:bg-red-100 rounded transition-colors"
                    title="Xóa đơn hàng"
                  >
                    <LuX className="w-3 h-3 text-red-500" />
                  </button>
                </div>
              </div>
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

        {/* Status Menu Dropdown - Animated */}
        <MiniPresence isOpen={showStatusMenu && isExpanded}>
          {({ state, onTransitionEnd }) => (
            <div
              ref={statusMenuRef}
              onTransitionEnd={onTransitionEnd}
              onClick={(e) => e.stopPropagation()}
              className={clsx(
                "presence-scale absolute left-0 top-full z-50 bg-white border border-slate-200 rounded-lg shadow-xl min-w-[220px] overflow-hidden",
                state === "enter" && "presence-scale--enter",
                state === "exit" && "presence-scale--exit",
              )}
            >
              <div className="p-2 space-y-1">
                {Object.entries(ORDER_STATUS_CONFIG).map(([status, config]) => (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(status as OrderStatus)}
                    className={clsx(
                      "w-full flex items-center gap-2 px-3 py-2 text-[0.85rem] font-medium rounded transition-colors",
                      order.orderStatus === status
                        ? "bg-blue-100 text-blue-700"
                        : "hover:bg-slate-50 text-slate-700",
                    )}
                  >
                    <span className="shrink-0">{config.icon}</span>
                    <span className="flex-1 text-left">{config.label}</span>
                    {order.orderStatus === status && <LuCheck className="w-4 h-4 text-blue-600" />}
                  </button>
                ))}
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
    onUpdateStatus,
    onDelete,
    onEdit,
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
            onUpdateStatus={onUpdateStatus}
            onDelete={onDelete}
            onEdit={onEdit}
          />
        ))}
      </div>
    )
  },
)

ConversationOrdersList.displayName = "ConversationOrdersList"

export default ConversationOrdersList
