/**
 * Utility functions và constants cho các message log của Order History và Webhook History
 * Quản lý tập trung tất cả các message và action types để dễ maintain và thống nhất
 */

/**
 * Enum cho các loại hành động trong order history
 */
export enum OrderHistoryAction {
  CREATED = "created",
  UPDATED = "updated",
  STATUS_CHANGED = "status_changed",
  ITEMS_UPDATED = "items_updated",
  CUSTOMER_UPDATED = "customer_updated",
  ADDRESS_UPDATED = "address_updated",
  PAYMENT_UPDATED = "payment_updated",
  CANCELLED = "cancelled",
  DELETED = "deleted",
}

/**
 * Enum cho các message log của order history
 */
export enum OrderHistoryLogMessage {
  // ============================================
  // TẠO VÀ CẬP NHẬT ĐƠN HÀNG
  // ============================================
  /** Đơn hàng được tạo */
  ORDER_CREATED = "Đơn hàng được tạo",

  /** Đơn hàng được tạo với số đơn hàng */
  ORDER_CREATED_WITH_NUMBER = "Đơn hàng #{orderNumber} được tạo",

  /** Đơn hàng được cập nhật */
  ORDER_UPDATED = "Đơn hàng được cập nhật",

  /** Đơn hàng được cập nhật với số đơn hàng */
  ORDER_UPDATED_WITH_NUMBER = "Đơn hàng #{orderNumber} được cập nhật",

  // ============================================
  // THAY ĐỔI TRẠNG THÁI
  // ============================================
  /** Trạng thái đơn hàng được thay đổi */
  STATUS_CHANGED = "Trạng thái đơn hàng được thay đổi từ {oldStatus} sang {newStatus}",

  // ============================================
  // CẬP NHẬT THÔNG TIN
  // ============================================
  /** Danh sách sản phẩm được cập nhật */
  ITEMS_UPDATED = "Danh sách sản phẩm được cập nhật ({itemsCount} sản phẩm)",

  /** Thông tin khách hàng được cập nhật */
  CUSTOMER_UPDATED = "Thông tin khách hàng được cập nhật",

  /** Địa chỉ giao hàng được cập nhật */
  ADDRESS_UPDATED = "Địa chỉ giao hàng được cập nhật",

  /** Thông tin thanh toán được cập nhật */
  PAYMENT_UPDATED = "Thông tin thanh toán được cập nhật từ {oldPaymentStatus} sang {newPaymentStatus}",

  // ============================================
  // HỦY VÀ XÓA
  // ============================================
  /** Đơn hàng đã được hủy */
  ORDER_CANCELLED = "Đơn hàng #{orderNumber} đã được hủy",

  /** Đơn hàng đã được xóa */
  ORDER_DELETED = "Đơn hàng #{orderNumber} đã được xóa",
}

/**
 * Enum cho các message log từ webhook
 */
export enum WebhookHistoryLogMessage {
  // ============================================
  // SHIPMENT HISTORY MESSAGES
  // ============================================
  /** Trạng thái vận đơn được cập nhật từ webhook */
  SHIPMENT_STATUS_UPDATED = "Trạng thái {statusLabel}",

  /** Cập nhật từ provider (không có status mapping) */
  SHIPMENT_UPDATED_FROM_PROVIDER = "Cập nhật từ {providerName}",

  /** Cập nhật với provider status label */
  SHIPMENT_UPDATED_WITH_PROVIDER_LABEL = "{providerStatusLabel}",

  /** Cập nhật với provider status raw */
  SHIPMENT_UPDATED_WITH_PROVIDER_STATUS = "{providerStatus}",

  // ============================================
  // ORDER HISTORY MESSAGES
  // ============================================
  /** Trạng thái đơn hàng được cập nhật từ webhook */
  ORDER_STATUS_UPDATED_FROM_SHIPMENT = "{providerName} - Cập nhật trạng thái đơn hàng sang {newOrderStatus}",

  /** Cập nhật đơn hàng từ webhook (không có order status change) */
  ORDER_UPDATED_FROM_SHIPMENT = "{providerName} - {shipmentDescription}",
}

/**
 * Helper function để format message với các tham số (dùng chung cho cả order và webhook history)
 */
export function formatHistoryMessage(
  message: OrderHistoryLogMessage | WebhookHistoryLogMessage,
  params?: Record<string, string | number | null | undefined>,
): string {
  let formattedMessage: string = message;

  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      const placeholder = `{${key}}`;
      const valueStr = value?.toString() || "";
      formattedMessage = formattedMessage.replace(placeholder, valueStr);
    });
  }

  return formattedMessage;
}
