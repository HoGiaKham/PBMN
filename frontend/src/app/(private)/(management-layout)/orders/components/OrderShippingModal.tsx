"use client"

import { useMemo } from "react"
import Modal from "@/components/common/modal/Modal"
import { OrderShipmentForm } from "@/components/common/order-shipment"
import type { Order } from "@/features/orders"
import type { IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"
import { ShipmentStatus } from "@/lib/shared/enums/order.enums"

interface OrderShippingModalProps {
  open: boolean
  order: Order | null
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  onClose: () => void
  onSubmit: () => Promise<void>
}

export default function OrderShippingModal({
  open,
  order,
  configs,
  loadingConfigs,
  onClose,
  onSubmit,
}: OrderShippingModalProps) {
  // Filter configs chỉ lấy SHIPPING type
  const shippingConfigs = configs.filter(
    (config) => config.type === IntegrationType.SHIPPING && config.isActive,
  )

  // Xác định mode và title dựa trên order và shipment status
  const { mode, title } = useMemo(() => {
    if (!order) {
      return { mode: "create", title: "Tạo vận đơn" }
    }

    const shipment = order.currentShipment || order.lastShipment
    const shipmentStatus = shipment?.status

    // Nếu chưa có shipment hoặc shipment có status = DRAFT -> Cập nhật đơn hàng
    if (!shipment || shipmentStatus === ShipmentStatus.DRAFT) {
      return {
        mode: "update_order",
        title: `Cập nhật đơn hàng #${order.orderNumber}`,
      }
    }

    // Nếu có shipment và đã gửi qua provider (khác DRAFT) -> Cập nhật vận đơn
    return {
      mode: "update_shipment",
      title: `Cập nhật vận đơn #${order.orderNumber}`,
    }
  }, [order])

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={title}
    >
      <OrderShipmentForm
        order={order}
        configs={shippingConfigs}
        loadingConfigs={loadingConfigs}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </Modal>
  )
}
