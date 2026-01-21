/**
 * Shared Enums for Integration
 * Sync với backend: backend/src/shared/enums/integration.enums.ts
 */

import { ShippingProvider } from "./order.enums"

/**
 * Loại tích hợp (Integration Type)
 */
export enum IntegrationType {
  SHIPPING = "shipping", // Vận chuyển
  ACCOUNTING = "accounting", // Kế toán
}

/**
 * Provider tích hợp (Integration Provider)
 */
export enum IntegrationProvider {
  // Shipping Providers
  GHN = "ghn", // Giao Hàng Nhanh
  GHTK = "ghtk", // Giao Hàng Tiết Kiệm
  VIETTEL_POST = "viettel_post", // Viettel Post
  SPX = "spx", // Shopee Express

  // Accounting Providers
  MISA = "misa", // MISA Accounting
}

/**
 * Map IntegrationProvider sang IntegrationType
 */
export const IntegrationProviderTypeMap: Record<IntegrationProvider, IntegrationType> = {
  // Shipping
  [IntegrationProvider.GHN]: IntegrationType.SHIPPING,
  [IntegrationProvider.GHTK]: IntegrationType.SHIPPING,
  [IntegrationProvider.VIETTEL_POST]: IntegrationType.SHIPPING,
  [IntegrationProvider.SPX]: IntegrationType.SHIPPING,

  // Accounting
  [IntegrationProvider.MISA]: IntegrationType.ACCOUNTING,
}

/**
 * Helper để lấy IntegrationType từ IntegrationProvider
 */
export function getIntegrationType(provider: IntegrationProvider): IntegrationType {
  return IntegrationProviderTypeMap[provider]
}

/**
 * Map IntegrationProvider sang tên hiển thị
 */
const IntegrationProviderNameMap: Record<IntegrationProvider, string> = {
  [IntegrationProvider.GHN]: "Giao Hàng Nhanh",
  [IntegrationProvider.GHTK]: "Giao Hàng Tiết Kiệm",
  [IntegrationProvider.VIETTEL_POST]: "Viettel Post",
  [IntegrationProvider.SPX]: "Shopee Express",
  [IntegrationProvider.MISA]: "MISA",
}

/**
 * Helper để lấy tên hiển thị của IntegrationProvider
 */
export function getProviderName(provider: IntegrationProvider): string {
  return IntegrationProviderNameMap[provider] || provider
}

/**
 * Helper để lấy ShippingProvider từ IntegrationProvider
 */
export function getShippingProvider(
  integrationProvider: IntegrationProvider | null,
): ShippingProvider {
  switch (integrationProvider) {
    case IntegrationProvider.GHN:
      return ShippingProvider.GHN
    case IntegrationProvider.GHTK:
      return ShippingProvider.GHTK
    case IntegrationProvider.VIETTEL_POST:
      return ShippingProvider.VIETTEL_POST
    case IntegrationProvider.SPX:
      return ShippingProvider.SPX
    default:
      return ShippingProvider.INTERNAL
  }
}
