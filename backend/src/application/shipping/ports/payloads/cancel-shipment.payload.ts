/**
 * Payload để hủy vận đơn
 */
export interface CancelShipmentPayload {
  trackingCode: string;
  token?: string;
  shopId?: string;
  // Integration config ID (uuidv7) - chỉ để truyền từ use case tổng xuống
  configId?: string;
}

