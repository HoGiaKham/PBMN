/**
 * Base config interface - tất cả config đều có token
 */
export interface BaseIntegrationConfig {
  token: string;
}

/**
 * GHN Config
 * - token: API token từ GHN
 * - shopIds: Danh sách shop IDs được chọn để sử dụng (có thể có nhiều shop)
 */
export interface GHNConfig extends BaseIntegrationConfig {
  readonly _brand?: "GHN";
}

/**
 * GHTK Config
 * - token: API token từ GHTK
 * - partnerCode: Mã đối tác (client source)
 */
export interface GHTKConfig extends BaseIntegrationConfig {
  readonly _brand?: "GHTK";
  partnerCode?: string; // Client Source / Partner Code
}

/**
 * Viettel Post Config
 * - token: API token từ Viettel Post
 */
export interface ViettelPostConfig extends BaseIntegrationConfig {
  readonly _brand?: "ViettelPost";
}

/**
 * SPX (Shopee Express) Config
 * - token: API token từ Shopee Express
 */
export interface SPXConfig extends BaseIntegrationConfig {
  readonly _brand?: "SPX";
}

/**
 * MISA Config
 * - token: API key từ MISA
 */
export interface MISAConfig extends BaseIntegrationConfig {
  companyCode?: string; // Mã doanh nghiệp trong MISA (nếu có)
}

/**
 * Union type cho tất cả config types
 */
export type IntegrationConfigData =
  | GHNConfig
  | GHTKConfig
  | ViettelPostConfig
  | SPXConfig
  | MISAConfig;
