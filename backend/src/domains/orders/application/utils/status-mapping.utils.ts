import { OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";

/**
 * Mapping ShipmentStatus sang label tiếng Việt
 */
const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  [ShipmentStatus.DRAFT]: "Nháp",
  [ShipmentStatus.PENDING]: "Chờ xử lý",
  [ShipmentStatus.PICKING]: "Đang lấy hàng",
  [ShipmentStatus.PICKED]: "Đã lấy hàng",
  [ShipmentStatus.DELIVERING]: "Đang vận chuyển/giao",
  [ShipmentStatus.DELIVERED]: "Đã giao",
  [ShipmentStatus.FAILED_DELIVERY]: "Giao thất bại",
  [ShipmentStatus.RETURNING]: "Đang hoàn",
  [ShipmentStatus.RETURNED]: "Đã hoàn",
  [ShipmentStatus.CANCELLED]: "Đã hủy",
};

/**
 * Mapping OrderStatus sang label tiếng Việt
 */
const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  [OrderStatus.NEW]: "Mới",
  [OrderStatus.CONFIRMED]: "Đã xác nhận",
  [OrderStatus.PENDING_SHIPMENT]: "Đã tạo vận đơn",
  [OrderStatus.DELIVERED]: "Đã giao",
  [OrderStatus.FAILED_DELIVERY]: "Giao thất bại",
  [OrderStatus.RETURNED]: "Đã hoàn",
  [OrderStatus.COMPLETED]: "Hoàn tất",
  [OrderStatus.CANCELLED]: "Đã hủy",
};

/**
 * Lấy label từ ShipmentStatus
 */
export function getShipmentStatusLabel(status: ShipmentStatus): string {
  return SHIPMENT_STATUS_LABELS[status] || status;
}

/**
 * Lấy label từ OrderStatus
 */
export function getOrderStatusLabel(status: OrderStatus): string {
  return ORDER_STATUS_LABELS[status] || status;
}

/**
 * Mapping từ GHN status sang ShipmentStatus nội bộ
 * Nếu status không có trong mapping, trả về null (không update)
 */
export function mapGHNStatusToShipmentStatus(
  ghnStatus: string,
): ShipmentStatus | null {
  const statusMap: Record<string, ShipmentStatus> = {
    // GHN status -> Internal status
    ready_to_pick: ShipmentStatus.PENDING,
    picking: ShipmentStatus.PICKING,
    picked: ShipmentStatus.PICKED,
    storing: ShipmentStatus.DELIVERING,
    delivering: ShipmentStatus.DELIVERING,
    delivered: ShipmentStatus.DELIVERED,
    delivery_fail: ShipmentStatus.FAILED_DELIVERY,
    return: ShipmentStatus.RETURNING,
    returned: ShipmentStatus.RETURNED,
    cancel: ShipmentStatus.CANCELLED,
    cancelled: ShipmentStatus.CANCELLED,
  };

  // Normalize status (lowercase, trim)
  const normalizedStatus = ghnStatus?.toLowerCase().trim();
  return statusMap[normalizedStatus] || null;
}

/**
 * Mapping từ Viettel Post status (ORDER_STATUS) sang ShipmentStatus nội bộ
 * Nếu status không có trong mapping, trả về null (không update)
 */
export function mapViettelPostStatusToShipmentStatus(
  status: number,
): ShipmentStatus | null {
  const statusMap: Record<number, ShipmentStatus> = {
    101: ShipmentStatus.CANCELLED, // ViettelPost hủy đơn hàng
    107: ShipmentStatus.CANCELLED, // Đối tác yêu cầu hủy
    201: ShipmentStatus.CANCELLED, // Hủy nhập phiếu gửi
    501: ShipmentStatus.DELIVERED, // Phát thành công
    503: ShipmentStatus.CANCELLED, // Hủy/Hoàn theo yêu cầu KH
    504: ShipmentStatus.RETURNED, // Chuyển trả người gửi
  };

  return statusMap[status] || null;
}

