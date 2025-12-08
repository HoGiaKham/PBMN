/**
 * ViettelPost API Endpoints Constants
 * Tập trung tất cả các đường dẫn API của ViettelPost để dễ quản lý và sử dụng
 */
export const GHTK_API_ENDPOINTS = {
  /**
   * Tính phí vận chuyển (SOC - Shipping Order Calculate)
   */
  CALCULATE_FEE: "/services/shipment/fee",

  /**
   * Tạo đơn hàng vận chuyển
   */
  CREATE_ORDER: "/services/shipment/order/?ver=1.5",

  /**
   * Hủy đơn hàng
   */
  CANCEL_ORDER: "/services/shipment/cancel",

  /**
   * Tra cứu vận đơn
   */
  TRACKING: "/services/shipment/v2",

  /**
   * Lấy danh sách kho/bưu cục (inventories)
   */
  GET_PICK_ADDRESSES: "/services/shipment/list_pick_add",
  

  PRINT_LABEL: "/services/label",
} as const;

