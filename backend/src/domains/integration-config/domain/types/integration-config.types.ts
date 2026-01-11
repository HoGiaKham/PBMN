
/**
 * GHN Config
 * - token: API token từ GHN
 * - shopIds: Danh sách shop IDs được chọn để sử dụng (có thể có nhiều shop)
 */
export interface GHNConfig {
  token: string;
}

/**
 * GHTK Config
 * - token: API token từ GHTK
 * - partnerCode: Mã đối tác (client source)
 */
export interface GHTKConfig {
  token: string;
  partnerCode?: string; // Client Source / Partner Code
}

/**
 * Viettel Post Config
 * - token: API token từ Viettel Post
 */
export interface ViettelPostConfig {
  token: string;
}

/**
 * SPX (Shopee Express) Config
 * - token: API token từ Shopee Express
 */
export interface SPXConfig {
  token: string;
}

/**
 * MISA Config
 * - token: API key từ MISA
 */
export interface MISAConfig {
  companyId?: string; // Mã doanh nghiệp trong MISA (nếu có)
  accessToken?: string;
  refreshToken?: string;
  userId?: string;
  userName?: string;
  password?: string;
  fullName?: string;
  taxCode?: string;
  organizationUnitID?: string;
  expiredAt?: Date;
}

/**
 * Union type cho tất cả config types
 */
export type IntegrationConfigData =
  | ShippingConfigData
  | AccountingConfigData

/**
 * Union type cho tất cả config types
 */
export type ShippingConfigData =
  | GHNConfig
  | GHTKConfig
  | ViettelPostConfig
  | SPXConfig

/**
* Union type cho tất cả config types
*/
export type AccountingConfigData =
  | MISAConfig