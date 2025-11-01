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
  NEW = "new",
  NEED_ATTENTION = "need_attention",
  RESTOCKING = "restocking",
  CONFIRMED = "confirmed",
  PACKAGING = "packaging",
  WAITING_FOR_PICKUP = "waiting_for_pickup",
  SHIPPED = "shipped",
  DELIVERED = "delivered",
  COLLECTED_MONEY = "collected_money",
  RETURNING = "returning",
  EXCHANGING = "exchanging",
  PARTIAL_RETURN = "partial_return",
  RETURNED = "returned",
  EXCHANGED = "exchanged",
  CANCELLED = "cancelled",
  DELETED_RECENTLY = "deleted_recently",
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

export const PAYMENT_STATUS_CONFIG = {
  [PaymentStatus.UNPAID]: { label: "Chưa trả", color: "text-red-600" },
  [PaymentStatus.PARTIAL]: { label: "Trả 1 phần", color: "text-yellow-600" },
  [PaymentStatus.PAID]: { label: "Đã trả đủ", color: "text-green-600" },
  [PaymentStatus.REFUNDED]: { label: "Đã hoàn", color: "text-gray-600" },
} as const
