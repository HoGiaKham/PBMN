"use client"

import type { IntegrationConfig } from "@/features/integration-config"
import { ORDER_STATUS_CONFIG } from "@/features/orders"
import type { Order } from "@/features/orders"
import { SHIPMENT_STATUS_CONFIG, ShipmentStatus } from "@/lib/shared/enums/order.enums"
import { memo, useMemo } from "react"
import clsx from "clsx"

interface OrderShipmentHeaderProps {
	order: Order | null | undefined
	selectedConfig: IntegrationConfig | null
	shipmentPermissions: {
		canSendShipment: boolean
		canCancelShipment: boolean
	}
	calculatingFee: boolean
	cancelling: boolean
	onCalculateFee: () => void
	onSendShipment: () => void
	onCancelShipment: () => void
	onShowHistory?: () => void
}

/**
 * Header component cho Order Shipment Form
 * Hiển thị thông tin đơn hàng, vận đơn và các action buttons
 */
export const OrderShipmentHeader = memo(({
	order,
	selectedConfig,
	shipmentPermissions,
	calculatingFee,
	cancelling,
	onCalculateFee,
	onSendShipment,
	onCancelShipment,
	onShowHistory,
}: OrderShipmentHeaderProps) => {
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
		<header className="px-4 py-3 border-b border-line">
			<div className="flex items-center justify-between">
				{/* Bên trái: Trạng thái đơn hàng và vận đơn */}
				<div className="flex items-center gap-4 flex-1">
					{/* Order Status */}
					<div className="flex items-center gap-1.5 text-[0.725rem]">
						<span className="text-slate-600 font-medium">Đơn hàng:</span>
						<span
							className={clsx(
								"px-3 py-0.5 rounded-full font-semibold border",
								orderStatusConfig?.color || "bg-slate-100",
								orderStatusConfig?.borderColor || "border-slate-700",
							)}
						>
							{orderStatusConfig?.label || order.orderStatus}
						</span>
					</div>

					{/* Shipment Status */}
					{shipment && shipmentStatusConfig && (
						<div className="flex items-center gap-1.5 text-[0.725rem]">
							<span className="text-slate-600 font-medium">Vận đơn:</span>
							<span
								className={clsx(
									"px-3 py-0.5 rounded-full font-semibold border",
									shipmentStatusConfig.bgColor,
									shipmentStatusConfig.textColor,
								)}
							>
								{shipmentStatusConfig.label}
							</span>
						</div>
					)}

					{/* Cảnh báo needCheck */}
					{shipment?.needCheck && (
						<div className="flex items-center gap-2 border-l-2 border-gray-300 pl-4">
							<svg
								className="h-4 w-4 flex-shrink-0 text-amber-600"
								fill="none"
								viewBox="0 0 24 24"
								strokeWidth={2}
								stroke="currentColor"
							>
								<path
									strokeLinecap="round"
									strokeLinejoin="round"
									d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
								/>
							</svg>
							<p className="text-[0.775rem] font-medium text-amber-800">
								Cần kiểm tra lại đơn hàng vận chuyển vì đơn hàng gốc đã bị cập nhật
							</p>
						</div>
					)}
				</div>

				{/* Bên phải: Action buttons */}
				<div className="flex items-center gap-2">
					{/* History Button - Always show */}
					{onShowHistory && (
						<button
							type="button"
							className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded hover:bg-slate-50 transition"
							onClick={onShowHistory}
						>
							Lịch sử đơn hàng
						</button>
					)}

					{/* Calculate Fee Button */}
					<button
						type="button"
						className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded hover:bg-slate-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
						onClick={onCalculateFee}
						disabled={calculatingFee || !selectedConfig}
					>
						{calculatingFee ? "Đang tính..." : "Tính phí"}
					</button>

					{/* Send Shipment Button */}
					{shipmentPermissions.canSendShipment && (
						<button
							type="button"
							className="px-3 py-1.5 text-xs font-semibold bg-primary text-white rounded hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
							onClick={onSendShipment}
							disabled={cancelling}
						>
							{cancelling ? "Đang gửi..." : "Gửi vận đơn"}
						</button>
					)}

					{/* Cancel Shipment Button */}
					{shipmentPermissions.canCancelShipment && (
						<button
							type="button"
							className="px-3 py-1.5 text-xs font-semibold bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
							onClick={onCancelShipment}
							disabled={cancelling}
						>
							{cancelling ? "Đang hủy..." : "Hủy vận đơn"}
						</button>
					)}
				</div>
			</div>
		</header>
	)
})

OrderShipmentHeader.displayName = "OrderShipmentHeader"

