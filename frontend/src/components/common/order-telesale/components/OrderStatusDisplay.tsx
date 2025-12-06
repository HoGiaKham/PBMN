"use client"

import { memo } from "react"
import { ORDER_STATUS_CONFIG } from "@/features/orders"
import { SHIPMENT_STATUS_CONFIG, ShipmentStatus } from "@/lib/shared/enums/order.enums"
import type { Order } from "@/features/orders"
import clsx from "clsx"

interface OrderStatusDisplayProps {
	order: Order | null | undefined
}

/**
 * Component hiển thị trạng thái đơn hàng và shipment
 */
export const OrderStatusDisplay = memo(({ order }: OrderStatusDisplayProps) => {
	if (!order) return null

	const shipment = order.currentShipment || order.lastShipment
	const orderStatusConfig = ORDER_STATUS_CONFIG[order.orderStatus as keyof typeof ORDER_STATUS_CONFIG]
	const shipmentStatusConfig = shipment
		? SHIPMENT_STATUS_CONFIG[shipment.status as ShipmentStatus]
		: null

	return (
		<div className="flex items-center gap-3 text-xs">
			{/* Order Status */}
			<div className="flex items-center gap-1.5">
				<span className="text-slate-600 font-medium">Đơn hàng:</span>
				<span
					className={clsx(
						"px-2 py-0.5 rounded-full font-semibold border",
						orderStatusConfig?.bgColor || "bg-slate-100",
						orderStatusConfig?.textColor || "text-slate-700",
						"border-line"
					)}
				>
					{orderStatusConfig?.label || order.orderStatus}
				</span>
			</div>

			{/* Shipment Status */}
			{shipment && shipmentStatusConfig && (
				<div className="flex items-center gap-1.5">
					<span className="text-slate-600 font-medium">Vận đơn:</span>
					<span
						className={clsx(
							"px-2 py-0.5 rounded-full font-semibold border",
							shipmentStatusConfig.bgColor,
							shipmentStatusConfig.textColor,
							"border-line"
						)}
					>
						{shipmentStatusConfig.label}
					</span>
					{shipment.trackingNumber && (
						<span className="text-slate-500">#{shipment.trackingNumber}</span>
					)}
				</div>
			)}
		</div>
	)
})

OrderStatusDisplay.displayName = "OrderStatusDisplay"

