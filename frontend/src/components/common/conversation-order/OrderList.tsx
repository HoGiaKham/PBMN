"use client"

import {
  Order,
  OrderStatus
} from "@/features/orders"
import { formatMessageTime, formatViCurrency } from "@/lib/server"
import clsx from "clsx"
import { AnimatePresence, motion } from "framer-motion"
import { memo, useCallback, useEffect, useRef, useState } from "react"
import {
  FaBoxOpen,
  FaCheckCircle,
  FaClock,
  FaCog,
  FaEdit,
  FaShippingFast,
  FaTimesCircle,
  FaUndo,
} from "react-icons/fa"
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

interface OrderListProps {
  orders: Order[]
  loading: boolean
  onSendReceipt?: (order: Order) => void
  onUpdateStatus?: (orderId: string, status: OrderStatus) => void
  onDelete?: (orderId: string) => void
  onEdit?: (order: Order) => void
}

const ORDER_STATUS_CONFIG = {
  [OrderStatus.PENDING]: {
    label: "Chờ xác nhận",
    badgeColor: "bg-amber-100 text-amber-700",
    headerColor: "bg-amber-600",
    borderColor: "border-amber-600",
    icon: <FaClock className="w-3.5 h-3.5" />,
  },
  [OrderStatus.CONFIRMED]: {
    label: "Đã xác nhận",
    badgeColor: "bg-sky-100 text-sky-700",
    headerColor: "bg-sky-600",
    borderColor: "border-sky-600",
    icon: <FaCheckCircle className="w-3.5 h-3.5" />,
  },
  [OrderStatus.PROCESSING]: {
    label: "Đang xử lý",
    badgeColor: "bg-violet-100 text-violet-700",
    headerColor: "bg-violet-600",
    borderColor: "border-violet-600",
    icon: <FaCog className="w-3.5 h-3.5" />,
  },
  [OrderStatus.SHIPPING]: {
    label: "Đang giao",
    badgeColor: "bg-fuchsia-100 text-fuchsia-700",
    headerColor: "bg-fuchsia-600",
    borderColor: "border-fuchsia-600",
    icon: <FaShippingFast className="w-3.5 h-3.5" />,
  },
  [OrderStatus.DELIVERED]: {
    label: "Đã giao",
    badgeColor: "bg-emerald-100 text-emerald-700",
    headerColor: "bg-emerald-600",
    borderColor: "border-emerald-600",
    icon: <FaBoxOpen className="w-3.5 h-3.5" />,
  },
  [OrderStatus.CANCELLED]: {
    label: "Đã hủy",
    badgeColor: "bg-rose-100 text-rose-700",
    headerColor: "bg-rose-600",
    borderColor: "border-rose-600",
    icon: <FaTimesCircle className="w-3.5 h-3.5" />,
  },
  [OrderStatus.RETURNED]: {
    label: "Đã trả",
    badgeColor: "bg-orange-100 text-orange-700",
    headerColor: "bg-orange-600",
    borderColor: "border-orange-600",
    icon: <FaUndo className="w-3.5 h-3.5" />,
  },
} as const;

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
                title="Cập nhật trạng thái"
              >
                <FaEdit className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Status Menu Dropdown - Animated */}
        <AnimatePresence>
          {showStatusMenu && isExpanded && (
            <motion.div
              ref={statusMenuRef}
              initial={{ opacity: 0, y: -5, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -5, scale: 0.95 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="absolute left-24 top-[88px] z-50 bg-white border border-slate-200 rounded-lg shadow-xl min-w-[220px] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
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
                    <span className="flex-shrink-0">{config.icon}</span>
                    <span className="flex-1 text-left">{config.label}</span>
                    {order.orderStatus === status && <LuCheck className="w-4 h-4 text-blue-600" />}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Expanded Content - White Background with Animation */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{
                height: { duration: 0.3, ease: [0.4, 0, 0.2, 1] },
                opacity: { duration: 0.2, ease: "easeInOut" },
              }}
              className="overflow-hidden"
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
                  {order.customer?.phones && order.customer.phones.length > 0 && (
                    <div className="flex items-center gap-3">
                      <LuPhone className="w-4 h-4 text-slate-600" />
                      <span className="text-[0.875rem] font-medium text-slate-900">
                        {order.customer?.phones[0]}
                      </span>
                    </div>
                  )}
                  {order.shippingAddress && (
                    <div className="flex items-start gap-3">
                      <LuMapPin className="w-4 h-4 text-slate-600" />
                      <span className="text-[0.875rem] font-medium text-slate-900">
                        {[
                          order.shippingAddress.street1,
                          order.shippingAddress.street2,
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
                    <div className="text-[0.85rem] font-semibold text-slate-700 mb-1">Sản phẩm:</div>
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
                  </span>
                  {" "}tại{" "}
                  <span className="font-medium text-slate-700">
                    {formatMessageTime(order.updatedAt)}
                  </span>
                </div>
                <div>
                  Tạo bởi{" "}
                  <span className="font-medium text-slate-700">
                    {order.creator?.fullName || "N/A"}
                  </span>
                  {" "}tại{" "}
                  <span className="font-medium text-slate-700">
                    {formatMessageTime(order.createdAt)}
                  </span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    )
  },
)

OrderItem.displayName = "OrderItem"

const OrderList = memo(
  ({ orders, loading, onSendReceipt, onUpdateStatus, onDelete, onEdit }: OrderListProps) => {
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

OrderList.displayName = "OrderList"

export default OrderList
