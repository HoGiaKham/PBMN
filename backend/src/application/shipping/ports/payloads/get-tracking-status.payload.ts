/**
 * Payload để lấy trạng thái vận đơn
 */
export interface GetTrackingStatusPayload {
  trackingCode: string;
  token?: string;
  shopId?: string;
  // Integration config ID (uuidv7) - chỉ để truyền từ use case tổng xuống
  configId?: string;
}

