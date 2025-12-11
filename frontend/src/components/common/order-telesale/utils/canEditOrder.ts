import { ShipmentStatus, OrderStatus } from "@/lib/shared/enums/order.enums"
import type { Order } from "@/features/orders"

/**
 * Kiểm tra xem telesale có thể edit đơn hàng hay không
 * - Có thể edit khi không có shipment hoặc shipment status là DRAFT
 * - Khi order status là CONFIRMED thì có thể tạo shipment mới
 */
export function canEditOrder(order: Order | null | undefined): boolean {
  if (!order) return true // Có thể edit khi tạo mới

  // Lấy shipment hiện tại
  const shipment = order.currentShipment

  // Nếu không có shipment, có thể edit
  if (!shipment) return true

  // Chỉ cho edit khi shipment status là DRAFT
  // Khi order status là CONFIRMED thì có thể tạo shipment mới (không edit được order nhưng có thể tạo shipment)
  if (order.orderStatus === OrderStatus.CONFIRMED) {
    return false // Không edit được order nhưng có thể tạo shipment mới
  }

  // Chỉ cho edit khi shipment status là DRAFT
  return shipment.status === ShipmentStatus.DRAFT
}

/**
 * Kiểm tra xem có thể tạo shipment mới hay không (cho telesale)
 */
export function canCreateShipment(order: Order | null | undefined): boolean {
  if (!order) return false // Phải có order mới tạo được shipment

  // Nếu chưa có shipment, có thể tạo
  if (!order.currentShipment) return true

  // Khi order status là CONFIRMED thì có thể tạo shipment mới
  return order.orderStatus === OrderStatus.CONFIRMED
}
