"use client"

import { showErrorToast } from "@/components/common/ToastMessage"
import Modal from "@/components/common/modal/Modal"
import { TelesaleOrderForm } from "@/components/common/order-telesale"
import { OrderFormSkeleton } from "@/components/common/order-form/OrderFormSkeleton"
import { TelesalesTask } from "@/features/telesales/types"
import type { Order } from "@/features/orders"
import { getOrderById } from "@/features/orders"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"
import { memo, useCallback, useEffect, useMemo, useState } from "react"

interface ModalOrderProps {
  task: TelesalesTask | null
  isOpen: boolean
  onClose: () => void
}

const ModalOrder = memo(({ task, isOpen, onClose }: ModalOrderProps) => {
  const [order, setOrder] = useState<Order | null>(null)
  const [loadingOrder, setLoadingOrder] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)

  // Function to load order data
  const loadOrder = useCallback(async () => {
    if (!task?.orderId) {
      setOrder(null)
      setIsInitializing(false)
      return
    }

    setLoadingOrder(true)
    try {
      const orderData = await getOrderById(task.orderId)
      setOrder(orderData)
    } catch (error: any) {
      console.error("Failed to load order:", error)
      showErrorToast({
        title: "Không thể tải đơn hàng",
        content: error?.message || "Vui lòng thử lại sau",
      })
    } finally {
      setLoadingOrder(false)
      setIsInitializing(false)
    }
  }, [task?.orderId])

  // Load order when modal opens and task has orderId
  // Reset order state when modal closes to ensure fresh data on next open
  useEffect(() => {
    if (isOpen) {
      // Reset state khi modal mở để đảm bảo load lại data mới
      setIsInitializing(true)
      if (task?.orderId) {
        loadOrder()
      } else {
        setOrder(null)
        // Delay để hiển thị skeleton một chút
        setTimeout(() => setIsInitializing(false), 300)
      }
    } else {
      // Reset order state khi modal đóng để đảm bảo data mới khi mở lại
      setOrder(null)
      setIsInitializing(true)
    }
  }, [isOpen, task?.orderId, loadOrder])

  // Lấy products từ flow của task
  const { getProductsByFlowId } = useTelesalesUserSettings()
  const availableProductList = useMemo(() => {
    if (!task?.flowId) return []
    const products = getProductsByFlowId(task.flowId)
    return products.map((p) => ({
      id: p.productId,
      name: p.productName || "",
      price: p.price || 0,
      unit: p.unit || undefined,
      category: p.categoryName ? { name: p.categoryName } : undefined,
    }))
  }, [getProductsByFlowId, task?.flowId])

  const title = task
    ? task.orderId
      ? `Chỉnh sửa đơn hàng - ${task.customerName || task.phone || "Khách hàng"}`
      : `Tạo đơn hàng - ${task.customerName || task.phone || "Khách hàng"}`
    : "Tạo đơn hàng"

  if (!task) {
    return (
      <Modal title={title} isOpen={isOpen} onClose={onClose}>
        <div className="p-6 text-center text-sm text-slate-500">
          Không tìm thấy thông tin khách hàng. Vui lòng thử lại.
        </div>
      </Modal>
    )
  }

  return (
    <Modal title={title} isOpen={isOpen} onClose={onClose}>
      {isInitializing || loadingOrder ? (
        <OrderFormSkeleton />
      ) : (
        <TelesaleOrderForm
          task={task}
          order={order || undefined}
          availableProducts={availableProductList}
          onCancel={onClose}
          onSuccess={(updatedOrder) => {
            // Update local state ngay lập tức, không reload để tránh lag
            if (updatedOrder?.id) {
              // Luôn set order mới từ updatedOrder để đảm bảo React detect được thay đổi
              // Merge với order cũ để giữ lại các thông tin khác nếu API response không đầy đủ
              setOrder((prevOrder) => {
                if (prevOrder?.id === updatedOrder.id) {
                  // Merge để giữ lại các thông tin như items, shipments nếu updatedOrder thiếu
                  // Tạo object mới hoàn toàn để đảm bảo React detect được thay đổi
                  return {
                    ...prevOrder,
                    ...updatedOrder,
                    // Đảm bảo giữ lại items và shipments nếu updatedOrder không có
                    items: updatedOrder.items || prevOrder.items,
                    currentShipment: updatedOrder.currentShipment || prevOrder.currentShipment,
                    lastShipment: updatedOrder.lastShipment || prevOrder.lastShipment,
                    // Đảm bảo orderStatus được update (quan trọng nhất)
                    orderStatus: updatedOrder.orderStatus,
                    // Đảm bảo statusTimeline được update nếu có
                    statusTimeline: updatedOrder.statusTimeline || prevOrder.statusTimeline,
                  }
                }
                // Nếu là order mới, trả về updatedOrder
                return updatedOrder
              })
            } else if (task?.orderId) {
              // Nếu không có updatedOrder nhưng có orderId, reload lại
              loadOrder()
            } else {
              // Nếu là tạo mới, set order mới
              setOrder(updatedOrder || null)
            }
          }}
        />
      )}
    </Modal>
  )
})

ModalOrder.displayName = "ModalOrder"

export default ModalOrder