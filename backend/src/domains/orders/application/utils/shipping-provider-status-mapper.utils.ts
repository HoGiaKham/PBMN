import { ShipmentStatus } from "src/shared/enums/order.enums";

/**
 * Utility functions để map status từ các shipping provider sang ShipmentStatus nội bộ
 * Tập trung tất cả các mapping logic để dễ maintain và mở rộng
 */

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

