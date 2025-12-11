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
  UpdateShipmentPayload,
  GetConfigPayload,
  PrintLabelPayload,
} from "./payloads";
import type {
  ShipmentResult,
  TrackingResult,
  CancelResult,
  FeeResult,
  UpdateShipmentResult,
  ConfigResult,
  PrintLabelResult,
} from "./results";

export interface ShippingProviderPort {
  /** Mã định danh của hãng vận chuyển: 'ghtk', 'ghn', 'vtp'... */
  readonly code: string;

  /** Tạo vận đơn - configId được truyền trong payload */
  createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult>;

  /** Hủy vận đơn - configId được truyền trong payload */
  cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult>;

  /** Cập nhật vận đơn - configId được truyền trong payload */
  updateShipment?(
    payload: UpdateShipmentPayload,
  ): Promise<UpdateShipmentResult>;

  /** Lấy trạng thái vận đơn - configId được truyền trong payload */
  getTrackingStatus(payload: GetTrackingStatusPayload): Promise<TrackingResult>;

  /** Tra cứu phí - Provider tự xử lý mapping và tạo payload phù hợp - configId được truyền trong payload */
  calculateFee(payload: CalculateFeePayload): Promise<FeeResult>;

  /** Lấy cấu hình provider (shops, service types, etc.) - configId và token được truyền trong payload */
  getConfig(payload: GetConfigPayload): Promise<ConfigResult>;

  /** In mã vận đơn - configId được truyền trong payload */
  printLabel(payload: PrintLabelPayload): Promise<PrintLabelResult>;
}
