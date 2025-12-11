/**
 * Base provider metadata - Mỗi provider sẽ extend và định nghĩa metadata riêng
 * Giống với CreateShipmentPayload để đảm bảo tính nhất quán
 */
export interface BaseProviderMetadata {
  [key: string]: any;
}

/**
 * GHN Provider Metadata
 */
export interface GHNProviderMetadata extends BaseProviderMetadata {
  token: string;
  shopId: string; // GHN shop ID
}

/**
 * GHTK Provider Metadata
 */
export interface GHTKProviderMetadata extends BaseProviderMetadata {
  token?: string;
  partnerCode?: string;
}

/**
 * ViettelPost Provider Metadata
 */
export interface VTPProviderMetadata extends BaseProviderMetadata {
  token?: string;
}
