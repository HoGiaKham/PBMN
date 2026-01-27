"use client"

import { showErrorToast } from "@/components/common/ToastMessage"
import Modal from "@/components/common/modal/Modal"
import { TelesaleOrderForm } from "@/components/common/order-telesale"
import type { Order } from "@/features/orders"
import { getOrderById } from "@/features/orders"
import type { TelesalesTask } from "@/features/telesales/types"
import { memo, useCallback, useEffect, useMemo, useState } from "react"
import { useTelesalesUserSettings } from "../contexts/TelesalesUserSettingsContext"

interface ModalOrderProps {
  task: TelesalesTask | null
  isOpen: boolean
  onClose: () => void
  readOnly?: boolean
}

const ModalOrder = memo(({ task, isOpen, onClose, readOnly = false }: ModalOrderProps) => {
  const [order, setOrder] = useState<Order | null>(null)
  const [title, setTitle] = useState<string>("")

  // Function to load order data
  const loadOrder = useCallback(async () => {
    if (!task?.orderId) {
      setOrder(null)
      return
    }

    try {
      const orderData = await getOrderById(task.orderId)
      setOrder(orderData)
    } catch (error: any) {
      console.error("Failed to load order:", error)
      showErrorToast({
        title: "Không thể tải đơn hàng",
        content: error?.message || "Vui lòng thử lại sau",
      })
    }
  }, [task?.orderId])

  // Load order when modal opens and task has orderId
  // Reset order state when modal closes to ensure fresh data on next open
  useEffect(() => {
    if (isOpen) {
      if (task?.orderId) {
        loadOrder()
      } else {
        setOrder(null)
      }
    } else {
      setOrder(null)
    }
  }, [isOpen, task?.orderId, loadOrder])

  // Lấy products và users từ flow của task
  const { getProductsByFlowId, getUsersByFlowId } = useTelesalesUserSettings()
  const availableProductList = useMemo(() => {
    if (!task?.flowId) return []
    return getProductsByFlowId(task.flowId)
  }, [getProductsByFlowId, task?.flowId])

  const availableUsersList = useMemo(() => {
    if (!task?.flowId) return []
    // Nếu task có groupUserId, chỉ lấy users trong group đó
    // Nếu không có groupUserId, lấy tất cả users trong flow
    return getUsersByFlowId(task.flowId, task.groupUserId)
  }, [getUsersByFlowId, task?.flowId, task?.groupUserId])


  // Get trackingNumber from loaded order data
  const shipment = order?.currentShipment || order?.lastShipment

  // Update title when task or order changes
  useEffect(() => {
    if (!task) {
      setTitle("Tạo đơn hàng")
      return
    }

    const orderNumber = task.order?.orderNumber
    const orderCode = orderNumber ? `#${orderNumber}` : undefined
    const sourceCode = task.flow?.sourceCode
    const orderInternal = sourceCode && orderCode ? `${sourceCode}${orderCode}` : orderCode || sourceCode || undefined
    const trackingNumber = shipment?.trackingNumber

    const newTitle = task.orderId
      ? `Chỉnh sửa đơn hàng - ${task.customerName || task.phone || "Khách hàng"} ${orderInternal ? `- ${orderInternal}` : ''} ${trackingNumber ? `- ${trackingNumber}` : ''}`
      : `Tạo đơn hàng - ${task.customerName || task.phone || "Khách hàng"}`

    setTitle(newTitle)
  }, [task, order, shipment])

  // Xác định readOnly dựa trên task.isEditable
  // const isReadOnly = task ? task.isEditable === false : false

  return (
    <Modal title={title} isOpen={isOpen} onClose={onClose}>
      {task ? (
        <TelesaleOrderForm
          task={task}
          order={order || undefined}
          availableProducts={availableProductList}
          availableUsers={availableUsersList}
          // readOnly={isReadOnly}
          readOnly={false}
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
      ) : (
        <div className="p-6 text-center text-sm text-slate-500">
          Không tìm thấy thông tin khách hàng. Vui lòng thử lại.
        </div>
      )}
    </Modal>
  )
})

ModalOrder.displayName = "ModalOrder"

export default ModalOrder
