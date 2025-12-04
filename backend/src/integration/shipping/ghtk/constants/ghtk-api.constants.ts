/**
 * ViettelPost API Endpoints Constants
 * Tập trung tất cả các đường dẫn API của ViettelPost để dễ quản lý và sử dụng
 */
export const GHTK_API_ENDPOINTS = {
  /**
   * Tính phí vận chuyển (SOC - Shipping Order Calculate)
   */
  CALCULATE_FEE: "/shiip/public-api/v2/shipping-order/soc",

  /**
   * Tạo đơn hàng vận chuyển
   */
  CREATE_ORDER: "/v2/order/createOrder1",

  /**
   * Tạo đơn hàng vận chuyển
   */
  UPDATE_ORDER: "/v2/order/createOrder1",

  /**
   * Hủy đơn hàng
   */
  CANCEL_ORDER: "",

  /**
   * Tra cứu vận đơn
   */
  TRACKING: "",

  /**
   * Lấy danh sách kho/bưu cục (inventories)
   */
  GET_PICK_ADDRESSES: "/services/shipment/list_pick_add",
} as const;

