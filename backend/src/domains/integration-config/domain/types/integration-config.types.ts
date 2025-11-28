import { IntegrationProvider } from "src/shared/enums/integration.enums";

/**
 * Base config interface - tất cả config đều có token
 */
export interface BaseIntegrationConfig {
  token: string;
  webhookSecret?: string;
}

/**
 * GHN Config
 * - token: API token từ GHN
 * - shopIds: Danh sách shop IDs được chọn để sử dụng (có thể có nhiều shop)
 */
export interface GHNConfig extends BaseIntegrationConfig {
  shopIds: string[]; // Danh sách shop IDs đã chọn
}

/**
 * GHTK Config
 * - token: API token từ GHTK
 * - partnerCode: Mã đối tác (client source)
 */
export interface GHTKConfig extends BaseIntegrationConfig {
  partnerCode?: string; // Client Source / Partner Code
}

/**
 * Viettel Post Config
 * - token: API token từ Viettel Post
 */
export interface ViettelPostConfig extends BaseIntegrationConfig {
  // Có thể thêm các field khác sau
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
  | MISAConfig;

/**
 * Type guard để check config type
 */
export function isGHNConfig(
  provider: IntegrationProvider,
  config: any,
): config is GHNConfig {
  return provider === IntegrationProvider.GHN;
}

export function isGHTKConfig(
  provider: IntegrationProvider,
  config: any,
): config is GHTKConfig {
  return provider === IntegrationProvider.GHTK;
}

