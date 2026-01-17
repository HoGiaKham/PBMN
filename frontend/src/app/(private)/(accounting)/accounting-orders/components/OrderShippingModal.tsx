"use client"

import { useMemo } from "react"
import Modal from "@/components/common/modal/Modal"
import { OrderShipmentView } from "@/components/common/order-accounting"
import type { IntegrationConfig } from "@/features/integration-config"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"

interface OrderShippingModalProps {
  open: boolean
  orderId: string | null
  orderNumber: number | null
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  onClose: () => void
}

export default function OrderShippingModal({
  open,
  orderId,
  orderNumber,
  configs,
  loadingConfigs,
  onClose,
}: OrderShippingModalProps) {
  // Filter configs chỉ lấy SHIPPING type
  const shippingConfigs = configs.filter(
    (config) => config.type === IntegrationType.SHIPPING && config.isActive,
  )

  // Title
  const title = useMemo(() => {
    if (!orderId) {
      return `Thông tin vận đơn - #${orderNumber}`
    }
    return `Thông tin vận đơn - #${orderNumber}`
  }, [orderId, orderNumber])

  if (!orderId) {
    return null
  }

  return (
    <Modal isOpen={open} onClose={onClose} title={title}>
      <OrderShipmentView
        orderId={orderId}
        configs={shippingConfigs}
        loadingConfigs={loadingConfigs}
        onClose={onClose}
      />
    </Modal>
  )
}
