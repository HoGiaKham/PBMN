/**
 * Shared Enums for Orders
 * Sync với backend: backend/src/shared/enums/order.enums.ts
 */

/**
 * Loại đơn hàng (nguồn tạo đơn)
 */
export enum OrderType {
  INBOX = "inbox",
  FACEBOOK = "facebook",
  ZALO = "zalo",
  WEBSITE = "website",
  PHONE = "phone",
  MANUAL = "manual",
  OTHER = "other",
}

/**
 * Trạng thái đơn hàng
 */
export enum OrderStatus {
  PENDING = "pending",
  CONFIRMED = "confirmed",
  PROCESSING = "processing",
  SHIPPING = "shipping",
  DELIVERED = "delivered",
  CANCELLED = "cancelled",
  RETURNED = "returned",
}

/**
 * Trạng thái thanh toán
 */
export enum PaymentStatus {
  UNPAID = "unpaid",
  PARTIAL = "partial",
  PAID = "paid",
  REFUNDED = "refunded",
}

/**
 * Phương thức thanh toán
 */
export enum PaymentMethod {
  COD = "cod",
  BANK_TRANSFER = "bank_transfer",
  MOMO = "momo",
  ZALOPAY = "zalopay",
  CREDIT_CARD = "credit_card",
  VNPAY = "vnpay",
  OTHER = "other",
}

/**
 * Phương thức vận chuyển
 */
export enum ShippingMethod {
  STANDARD = "standard",
  EXPRESS = "express",
  SAME_DAY = "same_day",
  SELF_PICKUP = "self_pickup",
}

/**
 * Nhà cung cấp vận chuyển
 */
export enum ShippingProvider {
  GHN = "ghn",
  GHTK = "ghtk",
  VNPOST = "vnpost",
  VIETTEL_POST = "viettel_post",
  J_AND_T = "j_and_t",
  NINJA_VAN = "ninja_van",
  GRAB = "grab",
  OTHER = "other",
}

// Config cho UI
export const ORDER_STATUS_CONFIG = {
  [OrderStatus.PENDING]: {
    label: "Chờ xác nhận",
    color: "bg-yellow-100 text-yellow-700",
    icon: "⏳",
  },
  [OrderStatus.CONFIRMED]: { label: "Đã xác nhận", color: "bg-blue-100 text-blue-700", icon: "✓" },
  [OrderStatus.PROCESSING]: {
    label: "Đang xử lý",
    color: "bg-indigo-100 text-indigo-700",
    icon: "⚙",
  },
  [OrderStatus.SHIPPING]: {
    label: "Đang giao",
    color: "bg-purple-100 text-purple-700",
    icon: "🚚",
  },
  [OrderStatus.DELIVERED]: { label: "Đã giao", color: "bg-green-100 text-green-700", icon: "✅" },
  [OrderStatus.CANCELLED]: { label: "Đã hủy", color: "bg-red-100 text-red-700", icon: "❌" },
  [OrderStatus.RETURNED]: { label: "Đã trả", color: "bg-gray-100 text-gray-700", icon: "↩" },
} as const

export const PAYMENT_STATUS_CONFIG = {
  [PaymentStatus.UNPAID]: { label: "Chưa trả", color: "text-red-600" },
  [PaymentStatus.PARTIAL]: { label: "Trả 1 phần", color: "text-yellow-600" },
  [PaymentStatus.PAID]: { label: "Đã trả đủ", color: "text-green-600" },
  [PaymentStatus.REFUNDED]: { label: "Đã hoàn", color: "text-gray-600" },
} as const
