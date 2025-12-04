/**
 * Kết quả cập nhật vận đơn
 */
export interface UpdateShipmentResult {
  success: boolean;
  trackingCode: string;
  message?: string;
  raw?: any; // vendor raw response (optional)
}

