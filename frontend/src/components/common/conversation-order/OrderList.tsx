"use client"

import {
  CUSTOMER_SOURCE_CONFIG,
  Order,
  ORDER_STATUS_CONFIG,
  OrderStatus,
  PAYMENT_STATUS_CONFIG,
} from "@/features/orders"
import { formatMessageTime } from "@/lib/server"
import {
  FaClock,
  FaCheckCircle,
  FaCog,
  FaShippingFast,
  FaBoxOpen,
  FaTimesCircle,
  FaUndo,
  FaCopy,
  FaEdit,
} from "react-icons/fa"
import {
  LuCreditCard as CreditCard,
  LuMapPin as MapPin,
  LuPackage as Package,
  LuPhone as Phone,
  LuSend as Send,
  LuTruck as Truck,
  LuUser as User,
  LuX as X,
  LuCheck as Check,
  LuChevronDown as ChevronDown,
} from "react-icons/lu"
import { motion, AnimatePresence } from "framer-motion"
import { memo, useCallback, useState, useRef, useEffect } from "react"
import clsx from "clsx"

interface OrderListProps {
  orders: Order[]
  loading: boolean
  onSendReceipt?: (order: Order) => void
  onUpdateStatus?: (orderId: string, status: OrderStatus) => void
  onDelete?: (orderId: string) => void
  onEdit?: (order: Order) => void
}

// Status icons mapping
const STATUS_ICONS = {
  [OrderStatus.PENDING]: <FaClock className="w-3.5 h-3.5" />,
  [OrderStatus.CONFIRMED]: <FaCheckCircle className="w-3.5 h-3.5" />,
  [OrderStatus.PROCESSING]: <FaCog className="w-3.5 h-3.5" />,
  [OrderStatus.SHIPPING]: <FaShippingFast className="w-3.5 h-3.5" />,
  [OrderStatus.DELIVERED]: <FaBoxOpen className="w-3.5 h-3.5" />,
  [OrderStatus.CANCELLED]: <FaTimesCircle className="w-3.5 h-3.5" />,
  [OrderStatus.RETURNED]: <FaUndo className="w-3.5 h-3.5" />,
}

// Status background colors for header
const STATUS_HEADER_COLORS = {
  [OrderStatus.PENDING]: "bg-yellow-50 border-yellow-200",
  [OrderStatus.CONFIRMED]: "bg-blue-50 border-blue-200",
  [OrderStatus.PROCESSING]: "bg-purple-50 border-purple-200",
  [OrderStatus.SHIPPING]: "bg-indigo-50 border-indigo-200",
  [OrderStatus.DELIVERED]: "bg-green-50 border-green-200",
  [OrderStatus.CANCELLED]: "bg-red-50 border-red-200",
  [OrderStatus.RETURNED]: "bg-orange-50 border-orange-200",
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
    const paymentConfig = PAYMENT_STATUS_CONFIG[order.paymentStatus]
    const sourceConfig = order.customer?.source
      ? CUSTOMER_SOURCE_CONFIG[order.customer.source]
      : null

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

    const formatCurrency = useCallback((amount: number) => {
      return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
      }).format(amount)
    }, [])

    const handleStatusChange = useCallback(
      (newStatus: OrderStatus) => {
        if (newStatus !== order.orderStatus) {
          onUpdateStatus?.(order.id, newStatus)
        }
        setShowStatusMenu(false)
      },
      [order.id, order.orderStatus, onUpdateStatus],
    )

    const handleCopyOrderNumber = useCallback(async () => {
      try {
        await navigator.clipboard.writeText(`#${order.orderNumber}`)
        alert(`Đã copy mã đơn hàng: #${order.orderNumber}`)
      } catch (error) {
        console.error("Failed to copy:", error)
      }
    }, [order.orderNumber])

    return (
      <div className="relative border rounded-lg overflow-hidden">
        {/* Header - Colored by status */}
        <div
          className={clsx(
            "p-3 cursor-pointer transition-all border",
            STATUS_HEADER_COLORS[order.orderStatus],
            isExpanded && "rounded-b-none",
          )}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center justify-between">
            {/* Order Number & Expand Indicator */}
            <div className="flex items-center gap-2 flex-1">
              <motion.div
                animate={{ rotate: isExpanded ? 180 : 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
              >
                <ChevronDown className="w-4 h-4 text-slate-600" />
              </motion.div>
              <span className="text-sm font-bold text-slate-800">#{order.orderNumber}</span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-1">
              {/* Send Confirmed */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onSendReceipt?.(order)
                }}
                className="flex items-center gap-1 px-2 py-1 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded transition-colors"
                title="Gửi xác nhận"
              >
                <Send className="w-3 h-3" />
                <span>Gửi</span>
              </button>

              {/* Update Status */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setShowStatusMenu(!showStatusMenu)
                }}
                className="flex items-center gap-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded transition-colors"
                title="Cập nhật trạng thái"
              >
                <FaEdit className="w-3 h-3" />
                <span>Trạng thái</span>
              </button>

              {/* Copy Order Number */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleCopyOrderNumber()
                }}
                className="p-1.5 bg-slate-600 hover:bg-slate-700 text-white rounded transition-colors"
                title="Copy mã đơn hàng"
              >
                <FaCopy className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Status Menu Dropdown - Animated */}
        <AnimatePresence>
          {showStatusMenu && (
            <motion.div
              ref={statusMenuRef}
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              className="absolute right-3 top-12 z-50 bg-white border border-slate-200 rounded-lg shadow-xl min-w-[200px] overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-2 space-y-1">
                {Object.entries(ORDER_STATUS_CONFIG).map(([status, config]) => (
                  <button
                    key={status}
                    onClick={() => handleStatusChange(status as OrderStatus)}
                    className={clsx(
                      "w-full flex items-center gap-2 px-3 py-2 text-xs font-medium rounded transition-colors",
                      order.orderStatus === status
                        ? "bg-blue-100 text-blue-700"
                        : "hover:bg-slate-50 text-slate-700",
                    )}
                  >
                    <span className="flex-shrink-0">{STATUS_ICONS[status as OrderStatus]}</span>
                    <span className="flex-1 text-left">{config.label}</span>
                    {order.orderStatus === status && <Check className="w-4 h-4 text-blue-600" />}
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
              <div className="p-3 bg-white border-t border-slate-200 space-y-3">
                {/* Current Status Display & Actions */}
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      {STATUS_ICONS[order.orderStatus]}
                      <span>Trạng thái:</span>
                    </span>
                    <span
                      className={`text-xs px-2 py-1 rounded-full font-medium ${statusConfig.color}`}
                    >
                      {statusConfig.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onEdit?.(order)}
                      className="flex items-center gap-1 px-2 py-1 text-xs bg-orange-600 text-white rounded hover:bg-orange-700 transition-colors"
                    >
                      <FaEdit className="w-3 h-3" />
                      Sửa đơn
                    </button>
                    <button
                      onClick={() => onDelete?.(order.id)}
                      className="p-1 hover:bg-red-100 rounded transition-colors"
                      title="Xóa đơn hàng"
                    >
                      <X className="w-3 h-3 text-red-500" />
                    </button>
                  </div>
                </div>

                {/* Customer Info */}
                <div className="space-y-1 pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-1.5">
                    <User className="w-3 h-3 text-slate-400" />
                    <span className="text-xs font-medium text-slate-700">
                      {order.customer?.name}
                    </span>
                    {sourceConfig && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${sourceConfig.color}`}
                      >
                        {sourceConfig.icon} {sourceConfig.label}
                      </span>
                    )}
                  </div>
                  {order.customer?.phones && order.customer.phones.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <Phone className="w-3 h-3 text-slate-400" />
                      <span className="text-xs text-slate-600">{order.customer.phones[0]}</span>
                    </div>
                  )}
                  {order.shippingAddress && (
                    <div className="flex items-start gap-1.5">
                      <MapPin className="w-3 h-3 text-slate-400 mt-0.5" />
                      <span className="text-xs text-slate-600 flex-1">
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
                  <div className="space-y-1 pb-2 border-b border-slate-100">
                    <div className="text-xs font-semibold text-slate-700 mb-1">Sản phẩm:</div>
                    {order.items.map((item) => (
                      <div key={item.id} className="flex justify-between text-xs">
                        <div className="flex-1">
                          <div className="font-medium text-slate-700">{item.title}</div>
                          {item.subtitle && (
                            <div className="text-slate-500 text-[10px]">{item.subtitle}</div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="text-slate-600">x{item.quantity}</div>
                          <div className="font-medium text-slate-700">
                            {formatCurrency(item.total)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Payment Info */}
                <div className="space-y-1 pb-2 border-b border-slate-100">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Tổng SP:</span>
                    <span className="font-medium">{formatCurrency(order.subtotal)}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Giảm giá:</span>
                      <span className="text-red-600">-{formatCurrency(order.discount)}</span>
                    </div>
                  )}
                  {order.shippingFee > 0 && (
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Phí ship:</span>
                      <span>{formatCurrency(order.shippingFee)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs pt-1 border-t border-slate-100">
                    <span className="font-semibold">Thành tiền:</span>
                    <span className="font-bold text-blue-600">
                      {formatCurrency(order.totalAmount)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CreditCard className="w-3 h-3 text-slate-400" />
                    <span className={`text-xs font-medium ${paymentConfig.color}`}>
                      {paymentConfig.label}
                    </span>
                  </div>
                </div>

                {/* Tracking & Notes */}
                {order.trackingNumber && (
                  <div className="flex items-center gap-1.5">
                    <Truck className="w-3 h-3 text-slate-400" />
                    <span className="text-xs text-slate-600">
                      Mã vận đơn:{" "}
                      <span className="font-mono font-medium">{order.trackingNumber}</span>
                    </span>
                  </div>
                )}

                {order.notes && (
                  <div className="p-2 bg-amber-50 border border-amber-100 rounded text-xs text-slate-600">
                    <span className="font-medium">Ghi chú: </span>
                    {order.notes}
                  </div>
                )}

                {order.customerNote && (
                  <div className="p-2 bg-blue-50 border border-blue-100 rounded text-xs text-slate-600">
                    <span className="font-medium">KH: </span>
                    {order.customerNote}
                  </div>
                )}

                {/* Footer */}
                <div className="text-[10px] text-slate-500 pt-2 border-t border-slate-100">
                  <span className="font-medium">
                    {order.creator?.fullName || order.creator?.username}
                  </span>
                  {" • "}
                  <span>{formatMessageTime(order.createdAt)}</span>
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
          <p className="text-xs text-slate-400">Đang tải...</p>
        </div>
      )
    }

    if (orders.length === 0) {
      return (
        <div className="text-center py-8">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-2" />
          <p className="text-xs text-slate-400 font-semibold">Chưa có đơn hàng</p>
        </div>
      )
    }

    return (
      <div className="p-3 space-y-2">
        <div className="flex items-center gap-2 mb-3">
          <Package className="w-4 h-4 text-slate-600" />
          <h5 className="text-sm font-semibold">Đơn hàng ({orders.length})</h5>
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
