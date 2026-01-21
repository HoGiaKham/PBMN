import { AccountingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";

/**
 * Payload để lấy template config từ accounting provider
 */
export interface GetTemplateConfigPayload {
  configId: string;
  config: AccountingConfigData;
}
