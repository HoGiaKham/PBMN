"use client"

import type { IntegrationConfig } from "@/features/integration-config"
import type { Order } from "@/features/orders"
import {
  ORDER_STATUS_CONFIG,
  OrderStatus,
  updateOrderStatus,
  updateShipmentStatus,
} from "@/features/orders"
import { SHIPMENT_STATUS_CONFIG, ShipmentStatus, ShippingProvider } from "@/lib/shared/enums/order.enums"
import { usePrintShipmentLabel } from "@/hooks/usePrintShipmentLabel"
import DefaultSelectDropdown from "@/components/common/form/dropdown/DefaultSelectDropdown"
import { showToast } from "@/components/common/ToastMessage"
import { useQueryClient } from "@tanstack/react-query"
import clsx from "clsx"
import { memo, useMemo, useState } from "react"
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
  sending: boolean
  hasChanges: boolean
  onCalculateFee: () => void
  onSendShipment: () => void
  onCancelShipment: () => void
  onShowHistory?: () => void
  onOrderUpdated?: (order: Order) => void // Callback khi order được update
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
    sending,
    hasChanges,
    onCalculateFee,
    onSendShipment,
    onCancelShipment,
    onShowHistory,
    onOrderUpdated,
  }: OrderShipmentHeaderProps) => {
    const queryClient = useQueryClient()
    const [updatingOrderStatus, setUpdatingOrderStatus] = useState(false)
    const [updatingShipmentStatus, setUpdatingShipmentStatus] = useState(false)
    // Local state cho dropdown (tạm thời chưa call API)
    const [localOrderStatus, setLocalOrderStatus] = useState<OrderStatus | null>(null)
    const [localShipmentStatus, setLocalShipmentStatus] = useState<ShipmentStatus | null>(null)

    const shipment = useMemo(() => {
      if (!order) return null
      return order.currentShipment || order.lastShipment
    }, [order])

    const shipmentStatusConfig = useMemo(() => {
      if (!shipment) return null
      const status = localShipmentStatus || shipment.status
      return SHIPMENT_STATUS_CONFIG[status as ShipmentStatus]
    }, [shipment, localShipmentStatus])

    // Options cho dropdown
    const orderStatusOptions = useMemo(() => {
      return Object.values(OrderStatus).map((status) => ({
        value: status,
        label: ORDER_STATUS_CONFIG[status as keyof typeof ORDER_STATUS_CONFIG]?.label || status,
      }))
    }, [])

    const shipmentStatusOptions = useMemo(() => {
      return Object.values(ShipmentStatus).map((status) => ({
        value: status,
        label: SHIPMENT_STATUS_CONFIG[status as ShipmentStatus]?.label || status,
      }))
    }, [])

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

    // Handle update order status
    const handleOrderStatusChange = async (newStatus: OrderStatus) => {
      if (!order || updatingOrderStatus) return

      try {
        setUpdatingOrderStatus(true)
        const updatedOrder = await updateOrderStatus(order.id, newStatus)
        setLocalOrderStatus(null) // Reset local state
        // Invalidate query để refresh order data
        await queryClient.invalidateQueries({ queryKey: ["orders", order.id, "detail"] })
        onOrderUpdated?.(updatedOrder)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã cập nhật trạng thái đơn hàng",
        })
      } catch (error: any) {
        setLocalOrderStatus(order.orderStatus) // Revert về status cũ
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể cập nhật trạng thái đơn hàng",
          content: error?.message || "Vui lòng thử lại sau",
        })
      } finally {
        setUpdatingOrderStatus(false)
      }
    }

    // Handle update shipment status
    const handleShipmentStatusChange = async (newStatus: ShipmentStatus) => {
      if (!shipment || !order || updatingShipmentStatus) return

      try {
        setUpdatingShipmentStatus(true)
        await updateShipmentStatus(shipment.id, newStatus)
        setLocalShipmentStatus(null) // Reset local state
        // Invalidate query để refresh order data
        await queryClient.invalidateQueries({ queryKey: ["orders", order.id, "detail"] })
        // Refetch order để có data mới nhất
        const { getOrderById } = await import("@/features/orders")
        const updatedOrder = await getOrderById(order.id)
        // Update query cache
        queryClient.setQueryData(["orders", order.id, "detail"], updatedOrder)
        onOrderUpdated?.(updatedOrder)
        showToast({
          type: "SUCCESS",
          status: "success",
          title: "Đã cập nhật trạng thái vận đơn",
        })
      } catch (error: any) {
        setLocalShipmentStatus(shipment.status) // Revert về status cũ
        showToast({
          type: "ERROR",
          status: "failed",
          title: "Không thể cập nhật trạng thái vận đơn",
          content: error?.message || "Vui lòng thử lại sau",
        })
      } finally {
        setUpdatingShipmentStatus(false)
      }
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
            {/* Order Status - Dropdown */}
            <div className="flex items-center gap-1.5 text-[0.725rem] min-w-max">
              <span className="text-slate-600 font-medium min-w-max">Đơn hàng:</span>
              <DefaultSelectDropdown
                options={orderStatusOptions}
                value={localOrderStatus || order.orderStatus}
                getLabel={(opt) => opt.label}
                getValue={(opt) => opt.value}
                onChange={(option) => {
                  if (option && option.value !== order.orderStatus) {
                    setLocalOrderStatus(option.value as OrderStatus)
                    handleOrderStatusChange(option.value as OrderStatus)
                  }
                }}
                disabled={true}
                buttonClassName="!py-0.5 !px-3 !text-[0.725rem] !h-auto !min-w-[150px]"
                dropdownClassName="!min-w-[220px]"
              />
            </div>

            {/* Shipment Status - Dropdown */}
            {shipment && shipmentStatusConfig && (
              <div className="flex items-center gap-1.5 text-[0.725rem] min-w-max">
                <span className="text-slate-600 font-medium min-w-max">Vận đơn:</span>
                <DefaultSelectDropdown
                  options={shipmentStatusOptions}
                  value={localShipmentStatus || shipment.status}
                  getLabel={(opt) => opt.label}
                  getValue={(opt) => opt.value}
                  onChange={(option) => {
                    if (option && option.value !== shipment.status) {
                      setLocalShipmentStatus(option.value as ShipmentStatus)
                      handleShipmentStatusChange(option.value as ShipmentStatus)
                    }
                  }}
                  disabled={shipment?.shippingProvider !== ShippingProvider.INTERNAL}
                  buttonClassName="!py-0.5 !px-3 !text-[0.725rem] !h-auto !min-w-[150px]"
                  dropdownClassName="!min-w-[220px]"
                />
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
            {
              shipmentPermissions.canSendShipment
              && shipment?.shippingProvider !== ShippingProvider.INTERNAL
              && (
                <button
                  type="button"
                  className="px-3 py-1.5 text-xs font-semibold bg-primary text-white rounded hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition"
                  onClick={onSendShipment}
                  disabled={sending || cancelling || hasChanges}
                  title={hasChanges ? "Vui lòng cập nhật vận đơn trước khi gửi" : ""}
                >
                  {sending ? "Đang gửi..." : "Gửi vận đơn"}
                </button>
              )}

            {/* Cancel Shipment Button */}
            {
              shipmentPermissions.canCancelShipment
              && shipment?.shippingProvider !== ShippingProvider.INTERNAL
              && (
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
