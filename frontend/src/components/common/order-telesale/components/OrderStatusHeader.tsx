"use client"

import { OrderStatus } from "@/lib/shared/enums/order.enums"
import { SHIPMENT_STATUS_CONFIG, ShipmentStatus } from "@/lib/shared/enums/order.enums"
import { ORDER_STATUS_CONFIG } from "@/features/orders"
import type { Order } from "@/features/orders"
import { memo, useMemo } from "react"
import clsx from "clsx"
import { OrderStatusActions } from "./OrderStatusActions"

interface OrderStatusHeaderProps {
  order: Order | null | undefined
  onStatusUpdated?: (updatedOrder: Order) => void
}

export const OrderStatusHeader = memo(({ order, onStatusUpdated }: OrderStatusHeaderProps) => {
  const statusBadgeMessage = useMemo(() => {
    if (!order) return null
    if (order.orderStatus === OrderStatus.NEW) {
      return "Đơn hàng mới cần bạn xác nhận"
    }
    if (order.orderStatus === OrderStatus.CONFIRMED) {
      return "Bạn đã xác nhận đơn hàng. Đơn hàng đang chờ để vận đơn"
    }
    return null
  }, [order])

  const shipment = useMemo(() => {
    if (!order) return null
    return order.currentShipment || order.lastShipment
  }, [order])

  const orderStatusConfig = useMemo(() => {
    if (!order) return null
    return ORDER_STATUS_CONFIG[order.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
  }, [order])

  const shipmentStatusConfig = useMemo(() => {
    if (!shipment) return null
    return SHIPMENT_STATUS_CONFIG[shipment.status as ShipmentStatus]
  }, [shipment])

  // Return null nếu chưa có order
  if (!order) {
    return null
  }

  return (
    <div
      className={clsx(
        "shrink-0 px-4 py-2.5 flex items-center justify-between border-b border-line",
      )}
    >
      {/* Bên trái: Trạng thái đơn hàng, vận đơn, mã vận đơn và message */}
      <div className="flex items-center gap-4 flex-1">
        {/* Order Status */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-slate-600 font-medium">Đơn hàng:</span>
          <span
            className={clsx(
              "px-2 py-0.5 rounded-full font-semibold border",
              orderStatusConfig?.color || "bg-slate-100",
              orderStatusConfig?.borderColor || "border-slate-700",
            )}
          >
            {orderStatusConfig?.label || order.orderStatus}
          </span>
        </div>

        {/* Shipment Status */}
        {shipment && shipmentStatusConfig && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-600 font-medium">Vận đơn:</span>
            <span
              className={clsx(
                "px-2 py-0.5 rounded-full font-semibold border",
                shipmentStatusConfig.bgColor,
                shipmentStatusConfig.textColor,
              )}
            >
              {shipmentStatusConfig.label}
            </span>
            {/* {shipment.trackingNumber && (
							<span className="text-slate-500">#{shipment.trackingNumber}</span>
						)} */}
          </div>
        )}

        {/* Message báo hiệu */}
        {statusBadgeMessage && (
          <span className="text-[0.775rem] font-medium text-slate-700">{statusBadgeMessage}</span>
        )}
      </div>

      {/* Bên phải: Action buttons */}
      <OrderStatusActions order={order} onStatusUpdated={onStatusUpdated} />
    </div>
  )
})

OrderStatusHeader.displayName = "OrderStatusHeader"
