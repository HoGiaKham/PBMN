import { OrderStatus, ShipmentStatus } from "src/shared/enums/order.enums";

export interface UpdateShipmentStatusByWebhookDto {
  trackingNumber: string;
  providerName: string;
  providerStatus: string | null;
  providerStatusLabel?: string | null;
  mappedStatus: ShipmentStatus | null;
  webhookTime?: Date;
  webhookLogId?: string;
  webhookMetadata?: Record<string, any>;
  reasonDeliveryFailed?: string | null;
}

export interface UpdateShipmentStatusByWebhookResult {
  ok: boolean;
  success: boolean;
  shipmentId?: string;
  orderId?: string;
  statusUpdated?: boolean;
  orderStatusUpdated?: boolean;
  message?: string;
  error?: string;
  mappedOrderStatus?: OrderStatus | null;
  skippedReason?: string;
}

