/**
 * MISA API Endpoints Constants
 * Tập trung tất cả các đường dẫn API của MISA để dễ quản lý và sử dụng
 */
export const MISA_API_ENDPOINTS = {
  /**
   * Xác thực tài khoản
   */
  VALIDATE: "/api/v2/oauth",

  /**
   * Tạo hóa đơn thuế giá trị gia tăng
   */
  SEND_VAT_INVOICES: "/api/v2/v3sainvoice",

} as const;
