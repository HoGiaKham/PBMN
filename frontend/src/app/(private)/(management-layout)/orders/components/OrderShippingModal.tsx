"use client"

import Modal from "@/components/common/modal/Modal"
import { OrderShipmentForm } from "@/components/common/order-shipment"
import type { Order } from "@/features/orders"
import type { IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"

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

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={order?.currentShipment ? `Cập nhật vận đơn #${order.orderNumber}` : `Tạo vận đơn cho đơn hàng #${order?.orderNumber}`}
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
