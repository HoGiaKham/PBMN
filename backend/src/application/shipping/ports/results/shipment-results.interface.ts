/**
 * Kết quả tạo vận đơn
 */
export interface ShipmentResult {
  trackingCode: string; // mã vận đơn
  fee?: number;
  estimatedDeliveryTime?: number; // thời gian giao hàng dự kiến (giờ)
  raw?: any; // vendor raw response (optional)
}

/**
 * Kết quả tra cứu trạng thái vận đơn
 */
export interface TrackingResult {
  status: string;
  raw?: any;
}

/**
 * Kết quả hủy vận đơn
 */
export interface CancelResult {
  success: boolean;
  raw?: any;
}

/**
 * Kết quả tính phí vận chuyển
 */
export interface FeeResult {
  fee: number;
  raw?: any;
}

