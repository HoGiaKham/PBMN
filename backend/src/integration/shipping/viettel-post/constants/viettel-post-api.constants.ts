/**
 * ViettelPost API Endpoints Constants
 * Tập trung tất cả các đường dẫn API của ViettelPost để dễ quản lý và sử dụng
 */
export const VIETTEL_POST_API_ENDPOINTS = {
  /**
   * Tính phí vận chuyển (SOC - Shipping Order Calculate)
   */
  CALCULATE_FEE: "/v2/order/getPrice",

  /**
   * Tạo đơn hàng vận chuyển
   */
  CREATE_ORDER: "/v2/order/createOrder",

  /**
   * Tạo đơn hàng vận chuyển
   */
  UPDATE_ORDER: "/v2/order/UpdateOrder",

  /**
   * Hủy đơn hàng
   */
  CANCEL_ORDER: "/v2/order/UpdateOrder",

  /**
   * Tra cứu vận đơn
   */
  TRACKING: "",

  /**
   * Lấy danh sách kho/bưu cục (inventories)
   */
  GET_INVENTORIES: "/v2/user/listInventory",

  /**
   * In mã vận đơn (printing code)
   */
  PRINT_LABEL: "/v2/order/printing-code",

  /**
   * Đăng nhập lấy token
   */
  VALIDATE_SHIPMENT: "/v2/user/Login",
} as const;
