"use client"

import { showErrorToast } from "@/components/common/ToastMessage"
import Modal from "@/components/common/modal/Modal"
import { TelesaleOrderForm } from "@/components/common/order-telesale"
import { OrderFormSkeleton } from "@/components/common/order-form/OrderFormSkeleton"
import { TelesalesTask } from "@/features/telesales/types"
import type { Order } from "@/features/orders"
import { getOrderById } from "@/features/orders"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"
import { memo, useEffect, useMemo, useState } from "react"

interface ModalOrderProps {
  task: TelesalesTask | null
  isOpen: boolean
  onClose: () => void
}

const ModalOrder = memo(({ task, isOpen, onClose }: ModalOrderProps) => {
  const [order, setOrder] = useState<Order | null>(null)
  const [loadingOrder, setLoadingOrder] = useState(false)
  const [isInitializing, setIsInitializing] = useState(true)

  // Load order when modal opens and task has orderId
  useEffect(() => {
    if (isOpen && task?.orderId) {
      setLoadingOrder(true)
      getOrderById(task.orderId)
        .then((orderData) => {
          setOrder(orderData)
        })
        .catch((error: any) => {
          console.error("Failed to load order:", error)
          showErrorToast({
            title: "Không thể tải đơn hàng",
            content: error?.message || "Vui lòng thử lại sau",
          })
        })
        .finally(() => {
          setLoadingOrder(false)
          setIsInitializing(false)
        })
    } else {
      setOrder(null)
      // Delay để hiển thị skeleton một chút
      setTimeout(() => setIsInitializing(false), 300)
    }
  }, [isOpen, task?.orderId])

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
          onSuccess={() => {
            onClose()
          }}
        />
      )}
    </Modal>
  )
})

ModalOrder.displayName = "ModalOrder"

export default ModalOrder