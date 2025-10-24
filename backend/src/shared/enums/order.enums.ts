/**
 * Shared Enums for Orders
 * Dùng chung cho cả Backend và Frontend
 */

/**
 * Loại đơn hàng (nguồn tạo đơn)
 */
export enum OrderType {
  INBOX = 'inbox',           // Từ inbox conversation (Facebook, Zalo, etc.)
  FACEBOOK = 'facebook',     // Từ Facebook Commerce
  ZALO = 'zalo',            // Từ Zalo
  WEBSITE = 'website',      // Từ Website
  PHONE = 'phone',          // Qua điện thoại
  MANUAL = 'manual',        // Tạo thủ công
  OTHER = 'other',          // Nguồn khác
}

/**
 * Trạng thái đơn hàng
 */
export enum OrderStatus {
  PENDING = 'pending',           // Chờ xác nhận
  CONFIRMED = 'confirmed',       // Đã xác nhận
  PROCESSING = 'processing',     // Đang xử lý
  SHIPPING = 'shipping',         // Đang giao hàng
  DELIVERED = 'delivered',       // Đã giao hàng
  CANCELLED = 'cancelled',       // Đã hủy
  RETURNED = 'returned',         // Đã trả hàng
}

/**
 * Trạng thái thanh toán
 */
export enum PaymentStatus {
  UNPAID = 'unpaid',       // Chưa thanh toán
  PARTIAL = 'partial',     // Thanh toán một phần
  PAID = 'paid',          // Đã thanh toán đủ
  REFUNDED = 'refunded',  // Đã hoàn tiền
}

/**
 * Phương thức thanh toán
 */
export enum PaymentMethod {
  COD = 'cod',                    // Thanh toán khi nhận hàng
  BANK_TRANSFER = 'bank_transfer', // Chuyển khoản ngân hàng
  MOMO = 'momo',                  // Ví MoMo
  ZALOPAY = 'zalopay',            // Ví ZaloPay
  CREDIT_CARD = 'credit_card',    // Thẻ tín dụng
  VNPAY = 'vnpay',                // VNPay
  OTHER = 'other',                // Phương thức khác
}

/**
 * Phương thức vận chuyển
 */
export enum ShippingMethod {
  STANDARD = 'standard',     // Giao hàng tiêu chuẩn
  EXPRESS = 'express',       // Giao hàng nhanh
  SAME_DAY = 'same_day',     // Giao trong ngày
  SELF_PICKUP = 'self_pickup', // Tự đến lấy
}

/**
 * Nhà cung cấp vận chuyển
 */
export enum ShippingProvider {
  GHN = 'ghn',           // Giao Hàng Nhanh
  GHTK = 'ghtk',         // Giao Hàng Tiết Kiệm
  VNPOST = 'vnpost',     // Bưu điện Việt Nam
  VIETTEL_POST = 'viettel_post', // Viettel Post
  J_AND_T = 'j_and_t',   // J&T Express
  NINJA_VAN = 'ninja_van', // Ninja Van
  GRAB = 'grab',         // GrabExpress
  OTHER = 'other',       // Khác
}

