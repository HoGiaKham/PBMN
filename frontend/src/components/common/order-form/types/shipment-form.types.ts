import type { Order, OrderItem } from "@/features/orders"
import type { IntegrationConfig } from "@/features/integration-config/services/integration-config.service"
import { IntegrationProvider } from "@/lib/shared/enums/integration.enums"

export interface ShipmentItemDimensions {
  weight: string // gram
  length: string // cm
  width: string // cm
  height: string // cm
}

export interface ShipmentFormItem extends OrderItem {
  dimensions: ShipmentItemDimensions
  enabled: boolean
}

export interface ShipmentFormValues {
  selectedConfigId: string | null
  selectedShopId: string | null
  items: Record<string, ShipmentFormItem>
}

export interface OrderShipmentFormProps {
  /** Order hiện tại */
  order: Order | null
  /** Integration configs (filtered by SHIPPING type) */
  configs: IntegrationConfig[]
  /** Loading state cho configs */
  loadingConfigs: boolean
  /** Callback khi submit */
  onSubmit: (payload: OrderShipmentSubmitPayload) => Promise<void>
  /** Callback khi cancel */
  onCancel: () => void
}

export interface OrderShipmentSubmitPayload {
  order: Order
  config: IntegrationConfig
  shopId?: string
  items: Array<{
    id: string
    name: string
    quantity: number
    price: number
    weight: number
    length: number
    width: number
    height: number
    sku?: string
  }>
  // Editable fields - sẽ override order values khi tạo shipment
  customerName?: string
  customerPhone?: string
  shippingAddressLine?: string
  shippingProvinceId?: string
  shippingDistrictId?: string
  shippingWardId?: string
  shippingCountry?: string
}

