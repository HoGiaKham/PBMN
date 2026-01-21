import { AccountingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";

/**
 * Payload để lấy thông tin hóa đơn VAT từ provider
 */
export interface GetReceiptPayload {
  /**
   * ID của hóa đơn (RefID từ MISA hoặc invoice ID)
   */
  invoiceId?: string;

  /**
   * ID của đơn hàng (order ID)
   */
  orderId?: string;

  /**
   * Cấu hình kế toán (taxCode, accessToken, etc.)
   */
  config: AccountingConfigData;
}
