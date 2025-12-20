import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderStatus, ShipmentHistorySource, ShipmentStatus } from "src/shared/enums/order.enums";

/**
 * DTO chung để tạo shipment history cho cả webhook và internal updates
 */
export interface CreateShipmentHistoryDto {
  shipment: OrderShipmentEntity;
  oldStatus: ShipmentStatus;
  newStatus: ShipmentStatus | null;
  oldOrderStatus?: OrderStatus;
  newOrderStatus?: OrderStatus | null;
  source: ShipmentHistorySource;

  // Cho internal updates
  userId?: string;

  // Cho webhook updates
  trackingNumber?: string;
  providerName?: string;
  providerStatus?: string | null;
  providerStatusLabel?: string | null;
  webhookMetadata?: Record<string, any>;
  webhookLogId?: string;
}

