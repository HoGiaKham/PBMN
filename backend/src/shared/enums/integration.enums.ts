/**
 * Loại tích hợp (Integration Type)
 * Phân loại các loại tích hợp khác nhau
 */
export enum IntegrationType {
  SHIPPING = "shipping", // Vận chuyển
  ACCOUNTING = "accounting", // Kế toán
}

/**
 * Provider tích hợp (Integration Provider)
 * Danh sách tất cả các nhà cung cấp tích hợp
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
};

/**
 * Helper để lấy IntegrationType từ IntegrationProvider
 */
export function getIntegrationType(provider: IntegrationProvider): IntegrationType {
  return IntegrationProviderTypeMap[provider];
}

/**
 * Helper để lấy danh sách providers theo type
 */
export function getProvidersByType(type: IntegrationType): IntegrationProvider[] {
  return Object.entries(IntegrationProviderTypeMap)
    .filter(([_, providerType]) => providerType === type)
    .map(([provider]) => provider as IntegrationProvider);
}

