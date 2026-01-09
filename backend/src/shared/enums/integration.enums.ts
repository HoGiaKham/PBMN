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
  SPX = "spx", // Shopee Express

  // Accounting Providers
  MISA = "misa", // MISA kế toán
}

/**
 * Tích hợp kế toán
 */
export enum AccountingProvider {
  MISA = "misa", // Misa kế toán 
}


/**
 * Map IntegrationProvider sang IntegrationType
 */
export const IntegrationProviderTypeMap: Record<
  IntegrationProvider,
  IntegrationType
> = {
  // Shipping
  [IntegrationProvider.GHN]: IntegrationType.SHIPPING,
  [IntegrationProvider.GHTK]: IntegrationType.SHIPPING,
  [IntegrationProvider.VIETTEL_POST]: IntegrationType.SHIPPING,
  [IntegrationProvider.SPX]: IntegrationType.SHIPPING,

  // Accounting
  [IntegrationProvider.MISA]: IntegrationType.ACCOUNTING,
};

/**
 * Helper để lấy IntegrationType từ IntegrationProvider
 */
export function getIntegrationType(
  provider: IntegrationProvider,
): IntegrationType {
  return IntegrationProviderTypeMap[provider];
}
