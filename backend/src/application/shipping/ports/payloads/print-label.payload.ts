/**
 * Order item để in mã vận đơn
 */
export interface PrintLabelOrderItem {
  shipmentId: string;
  orderId: string;
  trackingCode: string;
  configId: string;
}

/**
 * Payload để in mã vận đơn
 * Nhận mảng orders để có thể in nhiều mã vận đơn cùng lúc
 */
export interface PrintLabelPayload {
  orders: PrintLabelOrderItem[];
}

