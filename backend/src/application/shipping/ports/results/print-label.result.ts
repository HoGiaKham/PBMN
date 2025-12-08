import { ShippingProvider } from "src/shared/enums/order.enums";

/**
 * Kết quả in mã vận đơn
 */
export interface PrintLabelResult {
  labelUrl?: string; // URL để tải hoặc xem mã vận đơn (PDF, image, etc.) - có thể là relative path
  labelData?: string; // Token hoặc data để in mã vận đơn (optional)
  raw?: any; // vendor raw response (optional)
  provider?: ShippingProvider; // Provider trả về result này
}

