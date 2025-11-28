/**
 * Shared Enums for Integration
 * Sync với backend: backend/src/shared/enums/integration.enums.ts
 */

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

  // Accounting
  [IntegrationProvider.MISA]: IntegrationType.ACCOUNTING,
}

/**
 * Helper để lấy IntegrationType từ IntegrationProvider
 */
export function getIntegrationType(provider: IntegrationProvider): IntegrationType {
  return IntegrationProviderTypeMap[provider]
}

