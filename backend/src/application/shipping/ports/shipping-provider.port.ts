// Re-export all payloads
export * from "./payloads";

// Re-export all results
export * from "./results";

// Import types for interface
import type {
  CreateShipmentPayload,
  GetTrackingStatusPayload,
  CancelShipmentPayload,
  CalculateFeePayload,
} from "./payloads";
import type {
  ShipmentResult,
  TrackingResult,
  CancelResult,
  FeeResult,
} from "./results";

export interface ShippingProviderPort {
  /** Mã định danh của hãng vận chuyển: 'ghtk', 'ghn', 'vtp'... */
  readonly code: string;

  /** Tạo vận đơn - configId được truyền trong payload */
  createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult>;

  /** Lấy trạng thái vận đơn - configId được truyền trong payload */
  getTrackingStatus?(payload: GetTrackingStatusPayload): Promise<TrackingResult>;

  /** Hủy vận đơn - configId được truyền trong payload */
  cancelShipment?(payload: CancelShipmentPayload): Promise<CancelResult>;

  /** Tra cứu phí - Provider tự xử lý mapping và tạo payload phù hợp - configId được truyền trong payload */
  calculateFee?(payload: CalculateFeePayload): Promise<FeeResult>;
}
