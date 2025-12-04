import type { IntegrationConfig } from "@/features/integration-config"
import type { Order, OrderItem } from "@/features/orders/types/order.types"

// Re-export for convenience
export type { IntegrationConfig, Order, OrderItem }

/**
 * GHN shop structure
 */
export interface GhnShop {
  id: string
  name: string
  phone?: string
  address?: string
}

/**
 * Submit handler payload - matches backend CreateShipmentDto
 */
export interface ShipmentSubmitPayload {
  order: Order
  config: IntegrationConfig
  items: Array<{
    id: string
    name: string
    quantity: number
    price: number
    sku?: string
    weight: number
    length: number
    width: number
    height: number
  }>
  customerName?: string
  customerPhone?: string
  shippingAddressLine?: string
  shippingProvinceId?: string
  shippingDistrictId?: string
  shippingWardId?: string
  shippingCountry?: string
  // Provider metadata (shopId, token, etc)
  providerMetadata?: Record<string, any>
}

/**
 * Form props
 */
export interface OrderShipmentFormProps {
  order: Order | null
  configs: IntegrationConfig[]
  loadingConfigs: boolean
  onSubmit: () => Promise<void>  // Callback sau khi submit thành công
  onCancel: () => void
}

