import { OrderStatus, ShipmentStatus, ShippingProvider } from "src/shared/enums/order.enums";

export interface UpdateShipmentStatusByWebhookDto {
  trackingNumber: string;
  providerName: ShippingProvider;
  providerStatus: string | null;
  providerStatusLabel?: string | null;
  mappedStatus: ShipmentStatus | null;
  webhookTime?: Date;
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
