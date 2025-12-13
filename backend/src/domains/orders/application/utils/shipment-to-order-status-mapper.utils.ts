import {
  ShipmentStatus,
  OrderStatus,
} from "src/shared/enums/order.enums";

/**
 * Utility functions để map trạng thái shipment sang trạng thái order
 * Tập trung logic mapping để dễ maintain và đảm bảo tính nhất quán
 */

/**
 * Mapping từ ShipmentStatus sang OrderStatus
 * 
 * Logic mapping:
 * - DRAFT: Giữ nguyên order status (không đổi)
 * - PENDING, PICKING, PICKED, DELIVERING: PENDING_SHIPMENT (đang trong quá trình vận chuyển)
 * - DELIVERED: DELIVERED (đã giao hàng)
 * - CANCELLED: CANCELLED (đã hủy)
 * - FAILED_DELIVERY: FAILED_DELIVERY (giao thất bại)
 * - RETURNING: Giữ nguyên order status (có thể xử lý riêng nếu cần)
 * - RETURNED: RETURNED (đã hoàn về kho)
 * 
 * @param shipmentStatus - Trạng thái vận đơn
 * @returns OrderStatus tương ứng hoặc null nếu không cần thay đổi order status
 */
export function mapShipmentStatusToOrderStatus(
  shipmentStatus: ShipmentStatus,
): OrderStatus | null {
  const statusMap: Record<ShipmentStatus, OrderStatus | null> = {
    // Nháp - không thay đổi order status
    [ShipmentStatus.DRAFT]: null,

    // Các trạng thái đang trong quá trình vận chuyển -> PENDING_SHIPMENT
    [ShipmentStatus.PENDING]: OrderStatus.PENDING_SHIPMENT,
    [ShipmentStatus.PICKING]: OrderStatus.PENDING_SHIPMENT,
    [ShipmentStatus.PICKED]: OrderStatus.PENDING_SHIPMENT,
    [ShipmentStatus.DELIVERING]: OrderStatus.PENDING_SHIPMENT,

    // Đã giao hàng -> DELIVERED
    [ShipmentStatus.DELIVERED]: OrderStatus.DELIVERED,

    // Đã hủy -> CANCELLED
    [ShipmentStatus.CANCELLED]: OrderStatus.CANCELLED,

    // Giao thất bại -> FAILED_DELIVERY
    [ShipmentStatus.FAILED_DELIVERY]: OrderStatus.FAILED_DELIVERY,

    // Đang hoàn - giữ nguyên order status (có thể xử lý riêng)
    [ShipmentStatus.RETURNING]: null,

    // Đã hoàn -> RETURNED
    [ShipmentStatus.RETURNED]: OrderStatus.RETURNED,
  };

  return statusMap[shipmentStatus] ?? null;
}

