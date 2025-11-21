"use client"

import { useEffect, useState } from "react"
import Modal from "@/components/common/modal/Modal"
import { TelesalesTask } from "@/features/telesales/types"
import TelesalesTaskOrderForm from "./TelesalesTaskOrderForm"
import { getOrderById } from "@/features/orders/services/order-service"
import { Order } from "@/features/orders/types/order.types"
import { showToast } from "@/components/common/ToastMessage"

interface TaskOrderModalProps {
  task: TelesalesTask | null
  isOpen: boolean
  onClose: () => void
  onCreated?: () => void
}

export default function TelesalesTaskOrderModal({
  task,
  isOpen,
  onClose,
  onCreated,
}: TaskOrderModalProps) {
  const [order, setOrder] = useState<Order | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && task?.orderId) {
      setLoading(true)
      getOrderById(task.orderId)
        .then((orderData) => {
          setOrder(orderData)
        })
        .catch((error) => {
          console.error("Failed to load order:", error)
          showToast({
            type: "ERROR",
            status: "failed",
            title: "Không thể tải đơn hàng",
            content: error?.message || "Vui lòng thử lại sau",
          })
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setOrder(null)
    }
  }, [isOpen, task?.orderId])

  const title = task
    ? task.orderId
      ? `Chỉnh sửa đơn hàng · ${task.customerName || task.phone || "Khách hàng"}`
      : `Tạo đơn hàng · ${task.customerName || task.phone || "Khách hàng"}`
    : "Tạo đơn hàng"

  return (
    <Modal title={title} isOpen={isOpen} onClose={onClose}>
      {task ? (
        loading ? (
          <div className="p-6 text-center text-sm text-slate-500">
            Đang tải đơn hàng...
          </div>
        ) : (
          <TelesalesTaskOrderForm
            task={task}
            order={order || undefined}
            onCancel={onClose}
            onSuccess={() => {
              onCreated?.()
              onClose()
            }}
          />
        )
      ) : (
        <div className="p-6 text-center text-sm text-slate-500">
          Không tìm thấy thông tin khách hàng. Vui lòng thử lại.
        </div>
      )}
    </Modal>
  )
}

