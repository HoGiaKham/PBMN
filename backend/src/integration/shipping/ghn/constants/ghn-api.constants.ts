/**
 * GHN API Endpoints Constants
 * Tập trung tất cả các đường dẫn API của GHN để dễ quản lý và sử dụng
 */
export const GHN_API_ENDPOINTS = {
  /**
   * Tính phí vận chuyển (SOC - Shipping Order Calculate)
   */
  CALCULATE_FEE: "/shiip/public-api/v2/shipping-order/soc",

  /**
   * Tạo đơn hàng vận chuyển
   */
  CREATE_ORDER: "/shiip/public-api/v2/shipping-order/create",

  /**
   * Hủy đơn hàng
   */
  CANCEL_ORDER: "/shiip/public-api/v2/switch-status/cancel",

  /**
   * Tra cứu vận đơn
   */
  TRACKING: "/shiip/public-api/v2/shipping-order/detail",

  /**
   * Lấy danh sách tỉnh/thành phố
   */
  GET_PROVINCES: "/shiip/public-api/master-data/province",

  /**
   * Lấy danh sách quận/huyện
   */
  GET_DISTRICTS: "/shiip/public-api/master-data/district",

  /**
   * Lấy danh sách phường/xã
   */
  GET_WARDS: "/shiip/public-api/master-data/ward",

  /**
   * Lấy danh sách dịch vụ vận chuyển
   */
  GET_SERVICES: "/shiip/public-api/v2/shipping-order/available-services",

  /**
   * Lấy danh sách cửa hàng
   */
  GET_SHOPS: "/shiip/public-api/v2/shop/all",
} as const;

