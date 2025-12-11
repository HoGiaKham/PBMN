/**
 * Utility functions và constants cho các message log của Order Shipment History
 * Quản lý tập trung tất cả các message và action types để dễ maintain và thống nhất
 */

/**
 * Enum cho các loại hành động trong shipment history
 */
export enum ShipmentHistoryAction {
  CREATED = "created",
  UPDATED = "updated",
  CANCELLED = "cancelled",
  STATUS_CHANGED = "status_changed",
  TRACKING_UPDATED = "tracking_updated",
  ITEMS_UPDATED = "items_updated",
  PROVIDER_CHANGED = "provider_changed",
}

/**
 * Enum cho các message log của shipment history
 */
export enum ShipmentHistoryLogMessage {
  // ============================================
  // TẠO VÀ CẬP NHẬT VẬN ĐƠN
  // ============================================
  /** Vận đơn được tạo */
  SHIPMENT_CREATED = "Vận đơn được tạo",
  
  /** Vận đơn được tạo và gửi sang provider */
  SHIPMENT_CREATED_AND_SENT = "Vận đơn được tạo và gửi sang provider với mã {trackingCode}",
  
  /** Vận đơn được tạo ở trạng thái DRAFT */
  SHIPMENT_CREATED_DRAFT = "Vận đơn được tạo ở trạng thái DRAFT",
  
  /** Vận đơn được cập nhật */
  SHIPMENT_UPDATED = "Vận đơn được cập nhật",
  
  /** Vận đơn được cập nhật và gửi sang provider */
  SHIPMENT_UPDATED_AND_SENT = "Vận đơn được cập nhật và gửi sang provider với mã {trackingCode}",
  
  /** Vận đơn được cập nhật ở trạng thái DRAFT */
  SHIPMENT_UPDATED_DRAFT = "Vận đơn được cập nhật ở trạng thái DRAFT",

  // ============================================
  // HỦY VẬN ĐƠN
  // ============================================
  /** Vận đơn đã được hủy */
  SHIPMENT_CANCELLED = "Vận đơn {trackingNumber} đã được hủy",

  // ============================================
  // THAY ĐỔI TRẠNG THÁI
  // ============================================
  /** Trạng thái vận đơn được thay đổi */
  STATUS_CHANGED = "Trạng thái vận đơn được thay đổi từ {oldStatus} sang {newStatus}",

  // ============================================
  // CẬP NHẬT THÔNG TIN
  // ============================================
  /** Mã vận đơn được cập nhật */
  TRACKING_UPDATED = "Mã vận đơn được cập nhật thành {trackingNumber}",
  
  /** Danh sách sản phẩm được cập nhật */
  ITEMS_UPDATED = "Danh sách sản phẩm được cập nhật ({itemsCount} sản phẩm)",
  
  /** Nhà cung cấp vận chuyển được thay đổi */
  PROVIDER_CHANGED = "Nhà cung cấp vận chuyển được thay đổi từ {oldProvider} sang {newProvider}",
}

/**
 * Helper function để format message với các tham số
 */
export function formatShipmentHistoryMessage(
  message: ShipmentHistoryLogMessage,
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

