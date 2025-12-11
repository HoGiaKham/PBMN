"use client"

import type { IntegrationConfig } from "@/features/integration-config"
import type { Order } from "@/features/orders"
import { ORDER_STATUS_CONFIG } from "@/features/orders"
import { SHIPMENT_STATUS_CONFIG, ShipmentStatus } from "@/lib/shared/enums/order.enums"
import { usePrintShipmentLabel } from "@/hooks/usePrintShipmentLabel"
import clsx from "clsx"
import { memo, useMemo } from "react"
import { IoWarningOutline } from "react-icons/io5"

interface OrderShipmentHeaderProps {
  order: Order | null | undefined
  selectedConfig: IntegrationConfig | null
  shipmentPermissions: {
    canSendShipment: boolean
    canCancelShipment: boolean
  }
  calculatingFee: boolean
  cancelling: boolean
  submitting: boolean
  onCalculateFee: () => void
  onSendShipment: () => void
  onCancelShipment: () => void
  onShowHistory?: () => void
}

/**
 * Header component cho Order Shipment Form
 * Hiển thị thông tin đơn hàng, vận đơn và các action buttons
 */
export const OrderShipmentHeader = memo(
  ({
    order,
    selectedConfig,
    shipmentPermissions,
    calculatingFee,
    cancelling,
    submitting,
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

    // Check if can print label (cần có shipment, trackingNumber, shippingProvider, và configId)
    const canPrintLabel = useMemo(() => {
      if (!shipment || !order) return false
      if (!shipment.trackingNumber) return false
      if (!shipment.shippingProvider) return false
      if (!shipment.metadata?.configId) return false
      return true
    }, [shipment, order])

    // Sử dụng hook để xử lý in đơn
    const { printing: printingLabel, printLabels } = usePrintShipmentLabel()

    // Handle print label - tự động mở vì chỉ có 1 mã
    const handlePrintLabel = async () => {
      if (!shipment || !order || !canPrintLabel) return

      await printLabels(
        {
          orders: [
            {
              shipmentId: shipment.id,
              orderId: order.id,
              trackingCode: shipment.trackingNumber!,
              configId: shipment.metadata!.configId!,
              shippingProvider: shipment.shippingProvider!,
            },
          ],
        },
        true, // autoOpen = true vì chỉ có 1 mã
      )
    }

    // Return null nếu chưa có order
    if (!order) {
      return null
    }

    return (
      <header className="px-4 py-3 border-b border-line mb-px">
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
              <div className="flex items-center gap-1.5 border-l-2 border-gray-300 pl-4">
                <IoWarningOutline className="relative h-4 w-4 shrink-0 text-amber-800" />
                <p className="text-[0.8rem] font-medium text-amber-800">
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

            {/* Print Label Button */}
            {canPrintLabel && (
              <button
                type="button"
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 border border-slate-300 rounded hover:bg-slate-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handlePrintLabel}
                disabled={printingLabel || cancelling}
              >
                {printingLabel ? "Đang in..." : "In mã vận đơn"}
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
                disabled={submitting || cancelling}
              >
                {submitting ? "Đang gửi..." : "Gửi vận đơn"}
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
  },
)

OrderShipmentHeader.displayName = "OrderShipmentHeader"
