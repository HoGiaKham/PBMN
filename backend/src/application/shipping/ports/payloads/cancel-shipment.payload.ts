/**
 * Payload để hủy vận đơn
 */
export interface CancelShipmentPayload {
  orderId: string;
  trackingCode: string;
  // Integration config ID (uuidv7) - để lấy token
  configId: string;
  // Metadata từ shipment (shopId, serviceTypeId, etc)
  metadata?: {
    shopId?: string;
    [key: string]: any;
  };
}

