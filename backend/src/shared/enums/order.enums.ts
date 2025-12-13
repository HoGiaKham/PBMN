/**
 * Shared Enums for Orders
 * Dùng chung cho cả Backend và Frontend
 */

/**
 * Loại đơn hàng (nguồn tạo đơn)
 */
export enum OrderType {
  INBOX = "inbox", // Từ inbox conversation (Facebook, Zalo, etc.)
  FACEBOOK = "facebook", // Từ Facebook Commerce
  ZALO = "zalo", // Từ Zalo
  WEBSITE = "website", // Từ Website
  PHONE = "phone", // Qua điện thoại
  MANUAL = "manual", // Tạo thủ công
  OTHER = "other", // Nguồn khác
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
  UNPAID = "unpaid", // Chưa thanh toán
  PARTIAL = "partial", // Thanh toán một phần
  PAID = "paid", // Đã thanh toán đủ
  REFUNDED = "refunded", // Đã hoàn tiền
}

/**
 * Phương thức thanh toán
 */
export enum PaymentMethod {
  COD = "cod", // Thanh toán khi nhận hàng
  BANK_TRANSFER = "bank_transfer", // Chuyển khoản ngân hàng
  MOMO = "momo", // Ví MoMo
  ZALOPAY = "zalopay", // Ví ZaloPay
  CREDIT_CARD = "credit_card", // Thẻ tín dụng
  VNPAY = "vnpay", // VNPay
  OTHER = "other", // Phương thức khác
}

/**
 * Phương thức vận chuyển
 */
export enum ShippingMethod {
  STANDARD = "standard", // Giao hàng tiêu chuẩn
  EXPRESS = "express", // Giao hàng nhanh
  SAME_DAY = "same_day", // Giao trong ngày
  SELF_PICKUP = "self_pickup", // Tự đến lấy
}

/**
 * Nhà cung cấp vận chuyển
 */
export enum ShippingProvider {
  INTERNAL = "internal", // Đơn vị vận chuyển nội bộ
  GHN = "ghn", // Giao Hàng Nhanh
  GHTK = "ghtk", // Giao Hàng Tiết Kiệm
  SPX = "spx", // Shopee Express
  VIETTEL_POST = "viettel_post", // Viettel Post
}

/**
 * Nguồn thay đổi của shipment history
 */
export enum ShipmentHistorySource {
  INTERNAL = "internal", // Từ user call API
  SYSTEM = "system", // Hệ thống tự động thay đổi
  WEBHOOK = "webhook", // Thay đổi từ webhook
}
