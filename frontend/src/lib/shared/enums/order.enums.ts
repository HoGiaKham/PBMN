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
  CONFIRMED = "confirmed", // Đã xác nhận - Đơn hàng được xác nhận - Bởi người tạo đơn không phải người vận đơn
  PENDING_SHIPMENT = "pending_shipment", // Đã tạo vận đơn - Chờ xử lý
  DELIVERED = "delivered", // Đã giao - Đã giao thành công
  FAILED_DELIVERY = "failed_delivery", // Giao thất bại - Không giao được
  RETURNED = "returned", // Đã hoàn - Đã hoàn về kho
  COMPLETED = "completed", // Hoàn tất - Đã hoàn tất đơn hàng
  CANCELLED = "cancelled", // Đã hủy
}

/**
 * Trạng thái vận đơn
 */
export enum ShipmentStatus {
  DRAFT = "draft", // Nháp - Vận đơn mới tạo, chưa gửi sang provider
  PENDING = "pending", // Chờ xử lý - Vận đơn đã gửi sang provider
  PICKING = "picking", // Đang lấy hàng - Shipper đang tới lấy
  PICKED = "picked", // Đã lấy hàng - Đã lấy hàng thành công
  DELIVERING = "delivering", // Đang vận chuyển/giao - Đang trên đường giao hoặc shipper đang giao
  DELIVERED = "delivered", // Đã giao - Giao thành công
  FAILED_DELIVERY = "failed_delivery", // Giao thất bại - Không giao được
  RETURNING = "returning", // Đang hoàn - Đang hoàn hàng về
  RETURNED = "returned", // Đã hoàn - Đã hoàn về kho
  CANCELLED = "cancelled", // Đã hủy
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
  INTERNAL = "internal", // Đơn vị vận chuyển nội bộ
  GHN = "ghn",
  GHTK = "ghtk",
  SPX = "ShopXpress",
  VIETTEL_POST = "viettel_post",
}

export const ShippingProviderNameMap: Record<ShippingProvider, string> = {
  [ShippingProvider.INTERNAL]: "Đơn vị vận chuyển nội bộ",
  [ShippingProvider.GHN]: "Giao Hàng Nhanh",
  [ShippingProvider.GHTK]: "Giao Hàng Tiết Kiệm",
  [ShippingProvider.SPX]: "Shopee Express",
  [ShippingProvider.VIETTEL_POST]: "Viettel Post",
}

/**
 * Shipping Provider Color Config - dùng pattern Badge (bg-{color}-50 text-{color}-700 ring-1 ring-{color}-200)
 * Tập trung tất cả colors ở đây để dễ quản lý khi thêm provider mới
 */
export const SHIPPING_PROVIDER_COLORS: Record<ShippingProvider, string> = {
  [ShippingProvider.INTERNAL]: "bg-slate-50 text-slate-700 ring-1 ring-slate-200",
  [ShippingProvider.GHN]: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
  [ShippingProvider.GHTK]: "bg-green-50 text-green-700 ring-1 ring-green-200",
  [ShippingProvider.SPX]: "bg-orange-50 text-orange-700 ring-1 ring-orange-200",
  [ShippingProvider.VIETTEL_POST]: "bg-purple-50 text-purple-700 ring-1 ring-purple-200",
}

export const SHIPMENT_STATUS_CONFIG = {
  [ShipmentStatus.DRAFT]: {
    label: "Nháp",
    bgColor: "bg-gray-100",
    textColor: "text-gray-700",
  },
  [ShipmentStatus.PENDING]: {
    label: "Chờ xử lý",
    bgColor: "bg-slate-100",
    textColor: "text-slate-700",
  },
  [ShipmentStatus.PICKING]: {
    label: "Đang lấy hàng",
    bgColor: "bg-amber-100",
    textColor: "text-amber-700",
  },
  [ShipmentStatus.PICKED]: {
    label: "Đã lấy hàng",
    bgColor: "bg-cyan-100",
    textColor: "text-cyan-700",
  },
  [ShipmentStatus.DELIVERING]: {
    label: "Đang vận chuyển/giao",
    bgColor: "bg-blue-100",
    textColor: "text-blue-700",
  },
  [ShipmentStatus.DELIVERED]: {
    label: "Đã giao",
    bgColor: "bg-green-100",
    textColor: "text-green-700",
  },
  [ShipmentStatus.FAILED_DELIVERY]: {
    label: "Giao thất bại",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
  },
  [ShipmentStatus.RETURNING]: {
    label: "Đang hoàn",
    bgColor: "bg-orange-100",
    textColor: "text-orange-700",
  },
  [ShipmentStatus.RETURNED]: {
    label: "Đã hoàn",
    bgColor: "bg-purple-100",
    textColor: "text-purple-700",
  },
  [ShipmentStatus.CANCELLED]: {
    label: "Đã hủy",
    bgColor: "bg-red-100",
    textColor: "text-red-700",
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
