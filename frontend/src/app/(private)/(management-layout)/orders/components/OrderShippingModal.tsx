"use client"

import { useMemo } from "react"
import Modal from "@/components/common/modal/Modal"
import { OrderShipmentForm } from "@/components/common/order-shipment"
import type { IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"

interface OrderShippingModalProps {
  open: boolean
  orderId: string | null
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  onClose: () => void
  onSubmit: () => Promise<void>
}

export default function OrderShippingModal({
  open,
  orderId,
  configs,
  loadingConfigs,
  onClose,
  onSubmit,
}: OrderShippingModalProps) {
  // Filter configs chỉ lấy SHIPPING type
  const shippingConfigs = configs.filter(
    (config) => config.type === IntegrationType.SHIPPING && config.isActive,
  )

  // Title mặc định, sẽ được cập nhật trong OrderShipmentForm dựa trên order data
  const title = useMemo(() => {
    if (!orderId) {
      return "Tạo vận đơn"
    }
    return "Vận đơn"
  }, [orderId])

  if (!orderId) {
    return null
  }

  return (
    <Modal
      isOpen={open}
      onClose={onClose}
      title={title}
    >
      <OrderShipmentForm
        orderId={orderId}
        configs={shippingConfigs}
        loadingConfigs={loadingConfigs}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </Modal>
  )
}
