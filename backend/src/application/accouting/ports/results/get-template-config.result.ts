import { AccountingTemplate } from "src/domains/integration-config/domain/types/provider-response.types";

/**
 * Kết quả lấy template config
 */
export interface GetTemplateConfigResult {
  templates: AccountingTemplate[];
  message?: string;
}
