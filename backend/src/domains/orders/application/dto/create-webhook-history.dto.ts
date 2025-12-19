import { OrderShipmentEntity } from "../../domain/entities/order-shipment.entity";
import { OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";

export interface CreateWebhookHistoryDto {
  shipment: OrderShipmentEntity;
  trackingNumber: string;
  providerName: string; // Tên provider để hiển thị (ví dụ: "GHN", "GHTK", "ViettelPost")
  providerStatus: string | null; // Raw status từ provider (ví dụ: "delivering", "104")
  providerStatusLabel: string | null; // Label đã map (ví dụ: "Đang vận chuyển/giao")
  oldStatus: ShipmentStatus;
  newStatus: ShipmentStatus | null;
  oldOrderStatus?: OrderStatus;
  newOrderStatus?: OrderStatus | null;
  webhookMetadata?: Record<string, any>; // Metadata từ webhook để lưu vào changes
  webhookLogId?: string;
}
