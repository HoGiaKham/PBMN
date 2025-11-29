"use client"

import Modal from "@/components/common/modal/Modal"
import OrderShipmentForm from "@/components/common/order-form/OrderShipmentForm"
import type { OrderShippingSubmitPayload } from "@/components/common/order-form/types/shipment-form.types"
import type { Order } from "@/features/orders"
import type { IntegrationConfig } from "@/features/integration-config/services/integration-config.service"
import { IntegrationType } from "@/lib/shared/enums/integration.enums"

interface OrderShippingModalProps {
  open: boolean
  order: Order | null
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  onClose: () => void
  onSubmit: (payload: OrderShippingSubmitPayload) => Promise<void>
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
      title={shippingConfigs.length ? "Tạo vận đơn" : "Chưa có cấu hình vận chuyển hoạt động"}
    >
      <div className="w-[90vw] h-[80vh]">
        <OrderShipmentForm
          order={order}
          configs={shippingConfigs}
          loadingConfigs={loadingConfigs}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      </div>
    </Modal>
  )
}

// Export type để backward compatibility
export type { OrderShippingSubmitPayload } from "@/components/common/order-form/types/shipment-form.types"
