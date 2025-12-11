"use client"

import { showErrorToast, showSuccessToast } from "@/components/common/ToastMessage"
import { updateOrderStatus } from "@/features/orders/services/order.service"
import { OrderStatus } from "@/lib/shared/enums/order.enums"
import type { Order } from "@/features/orders"
import { memo, useCallback, useState } from "react"

interface OrderStatusActionsProps {
  order: Order | null | undefined
  onStatusUpdated?: (updatedOrder: Order) => void
}

export const OrderStatusActions = memo(({ order, onStatusUpdated }: OrderStatusActionsProps) => {
  const [isConfirming, setIsConfirming] = useState(false)
  const [isCanceling, setIsCanceling] = useState(false)

  const canConfirm = order?.orderStatus === OrderStatus.NEW
  const canCancelConfirm = order?.orderStatus === OrderStatus.CONFIRMED

  const handleConfirm = useCallback(async () => {
    if (!order?.id || !canConfirm) {
      return
    }

    setIsConfirming(true)
    try {
      const updatedOrder = await updateOrderStatus(order.id, OrderStatus.CONFIRMED)

      showSuccessToast({
        title: "Xác nhận đơn hàng thành công",
        content: `Đã xác nhận đơn hàng #${updatedOrder.orderNumber}`,
      })

      onStatusUpdated?.(updatedOrder)
    } catch (error: any) {
      showErrorToast({
        title: "Không thể xác nhận đơn hàng",
        content: error.message || "Vui lòng thử lại sau",
      })
    } finally {
      setIsConfirming(false)
    }
  }, [order?.id, canConfirm, onStatusUpdated])

  const handleCancelConfirm = useCallback(async () => {
    if (!order?.id || !canCancelConfirm) {
      return
    }

    setIsCanceling(true)
    try {
      const updatedOrder = await updateOrderStatus(order.id, OrderStatus.NEW)

      showSuccessToast({
        title: "Hủy xác nhận đơn hàng thành công",
        content: `Đã hủy xác nhận đơn hàng #${updatedOrder.orderNumber}`,
      })

      onStatusUpdated?.(updatedOrder)
    } catch (error: any) {
      showErrorToast({
        title: "Không thể hủy xác nhận đơn hàng",
        content: error.message || "Vui lòng thử lại sau",
      })
    } finally {
      setIsCanceling(false)
    }
  }, [order?.id, canCancelConfirm, onStatusUpdated])

  if (!order) {
    return null
  }

  return (
    <div className="flex items-center gap-2">
      {canConfirm && (
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isConfirming || isCanceling}
          className="px-3 py-1.5 rounded bg-primary text-white text-[0.775rem] font-semibold hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition whitespace-nowrap"
        >
          {isConfirming ? "Đang xác nhận..." : "Xác nhận"}
        </button>
      )}
      {canCancelConfirm && (
        <button
          type="button"
          onClick={handleCancelConfirm}
          disabled={isConfirming || isCanceling}
          className="px-3 py-1.5 rounded bg-red-600 text-white text-[0.775rem] font-semibold hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition whitespace-nowrap"
        >
          {isCanceling ? "Đang hủy..." : "Hủy xác nhận"}
        </button>
      )}
    </div>
  )
})

OrderStatusActions.displayName = "OrderStatusActions"
