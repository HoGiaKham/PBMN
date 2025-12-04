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
  NEW = "new", // Mới - Đơn hàng mới tạo
  PENDING_SHIPMENT = "pending_shipment", // Đã tạo vận đơn - Chờ xử lý
  CONFIRMED = "confirmed", // Đã xác nhận - Đơn hàng được xác nhận
  DELIVERED = "delivered", // Đã giao - Đã giao thành công
  COMPLETED = "completed", // Hoàn tất - Đã hoàn tất đơn hàng
  CANCELLED = "cancelled", // Đã hủy
}

/**
 * Trạng thái vận đơn
 */
export enum ShipmentStatus {
  PENDING = "pending",
  PICKING = "picking",
  PICKED = "picked",
  IN_TRANSIT = "in_transit",
  OUT_FOR_DELIVERY = "out_for_delivery",
  DELIVERED = "delivered",
  FAILED_DELIVERY = "failed_delivery",
  RETURNING = "returning",
  RETURNED = "returned",
  CANCELLED = "cancelled",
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
  SPX = "ShopXpress",
  VIETTEL_POST = "viettel_post",
}

export const ShippingProviderNameMap: Record<ShippingProvider, string> = {
  [ShippingProvider.GHN]: "Giao Hàng Nhanh",
  [ShippingProvider.GHTK]: "Giao Hàng Tiết Kiệm",
  [ShippingProvider.SPX]: "Shopee Express",
  [ShippingProvider.VIETTEL_POST]: "Viettel Post",
}

// ORDER_STATUS_CONFIG moved to order-status-config.tsx
const ORDER_STATUS_CONFIG = {
  [OrderStatus.NEW]: { 
    label: "Mới", 
    bgColor: "bg-blue-100", 
    textColor: "text-blue-700" 
  },
  [OrderStatus.PENDING_SHIPMENT]: { 
    label: "Đã tạo vận đơn", 
    bgColor: "bg-amber-100", 
    textColor: "text-amber-700" 
  },
  [OrderStatus.CONFIRMED]: { 
    label: "Đã xác nhận", 
    bgColor: "bg-cyan-100", 
    textColor: "text-cyan-700" 
  },
  [OrderStatus.DELIVERED]: { 
    label: "Đã giao", 
    bgColor: "bg-green-100", 
    textColor: "text-green-700" 
  },
  [OrderStatus.COMPLETED]: { 
    label: "Hoàn tất", 
    bgColor: "bg-emerald-100", 
    textColor: "text-emerald-700" 
  },
  [OrderStatus.CANCELLED]: { 
    label: "Đã hủy", 
    bgColor: "bg-red-100", 
    textColor: "text-red-700" 
  },
} as const

export const SHIPMENT_STATUS_CONFIG = {
  [ShipmentStatus.PENDING]: { 
    label: "Chờ xử lý", 
    bgColor: "bg-slate-100", 
    textColor: "text-slate-700" 
  },
  [ShipmentStatus.PICKING]: { 
    label: "Đang lấy hàng", 
    bgColor: "bg-amber-100", 
    textColor: "text-amber-700" 
  },
  [ShipmentStatus.PICKED]: { 
    label: "Đã lấy hàng", 
    bgColor: "bg-cyan-100", 
    textColor: "text-cyan-700" 
  },
  [ShipmentStatus.IN_TRANSIT]: { 
    label: "Đang vận chuyển", 
    bgColor: "bg-blue-100", 
    textColor: "text-blue-700" 
  },
  [ShipmentStatus.OUT_FOR_DELIVERY]: { 
    label: "Đang giao", 
    bgColor: "bg-indigo-100", 
    textColor: "text-indigo-700" 
  },
  [ShipmentStatus.DELIVERED]: { 
    label: "Đã giao", 
    bgColor: "bg-green-100", 
    textColor: "text-green-700" 
  },
  [ShipmentStatus.FAILED_DELIVERY]: { 
    label: "Giao thất bại", 
    bgColor: "bg-red-100", 
    textColor: "text-red-700" 
  },
  [ShipmentStatus.RETURNING]: { 
    label: "Đang hoàn", 
    bgColor: "bg-orange-100", 
    textColor: "text-orange-700" 
  },
  [ShipmentStatus.RETURNED]: { 
    label: "Đã hoàn", 
    bgColor: "bg-purple-100", 
    textColor: "text-purple-700" 
  },
  [ShipmentStatus.CANCELLED]: { 
    label: "Đã hủy", 
    bgColor: "bg-red-100", 
    textColor: "text-red-700" 
  },
} as const

export const PAYMENT_STATUS_CONFIG = {
  [PaymentStatus.UNPAID]: { label: "Chưa trả", color: "text-red-600" },
  [PaymentStatus.PARTIAL]: { label: "Trả 1 phần", color: "text-yellow-600" },
  [PaymentStatus.PAID]: { label: "Đã trả đủ", color: "text-green-600" },
  [PaymentStatus.REFUNDED]: { label: "Đã hoàn", color: "text-gray-600" },
} as const

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.COD]: "COD",
  [PaymentMethod.BANK_TRANSFER]: "Chuyển khoản",
  [PaymentMethod.MOMO]: "MoMo",
  [PaymentMethod.ZALOPAY]: "ZaloPay",
  [PaymentMethod.CREDIT_CARD]: "Thẻ tín dụng",
  [PaymentMethod.VNPAY]: "VNPay",
  [PaymentMethod.OTHER]: "Khác",
}

/**
 * Helper functions
 */
export function getPaymentStatusLabel(status: PaymentStatus): string {
  return PAYMENT_STATUS_CONFIG[status]?.label || status
}

export function getPaymentMethodLabel(method: PaymentMethod): string {
  return PAYMENT_METHOD_LABELS[method] || method
}