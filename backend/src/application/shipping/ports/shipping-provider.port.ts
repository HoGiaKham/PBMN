// Re-export all payloads
export * from "./payloads";

// Re-export all results
export * from "./results";

// Import types for interface
import type {
  CalculateFeePayload,
  CancelShipmentPayload,
  CreateShipmentPayload,
  GetConfigPayload,
  GetTrackingStatusPayload,
  PrintLabelPayload,
  UpdateShipmentPayload,
} from "./payloads";
import { ValidateShipmentPayload } from "./payloads/validate-shipment.payload";
import type {
  CancelResult,
  ConfigResult,
  FeeResult,
  PrintLabelResult,
  ShipmentResult,
  TrackingResult,
  UpdateShipmentResult,
} from "./results";
import { ValidateShipmentResult } from "./results/validate-shipment.result";

export interface ShippingProviderPort {
  /** Mã định danh của hãng vận chuyển: 'ghtk', 'ghn', 'vtp'... */
  readonly code: string;

  /** Tạo vận đơn - configId được truyền trong payload */
  createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult>;

  /** Hủy vận đơn - configId được truyền trong payload */
  cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult>;

  /** Cập nhật vận đơn - configId được truyền trong payload */
  updateShipment?(payload: UpdateShipmentPayload): Promise<UpdateShipmentResult>;

  /** Lấy trạng thái vận đơn - configId được truyền trong payload */
  getTrackingStatus(payload: GetTrackingStatusPayload): Promise<TrackingResult>;

  /** Tra cứu phí - Provider tự xử lý mapping và tạo payload phù hợp - configId được truyền trong payload */
  calculateFee(payload: CalculateFeePayload): Promise<FeeResult>;

  /** Lấy cấu hình provider (shops, service types, etc.) - configId và token được truyền trong payload */
  getConfig(payload: GetConfigPayload): Promise<ConfigResult>;

  /** In mã vận đơn - configId được truyền trong payload */
  printLabel(payload: PrintLabelPayload): Promise<PrintLabelResult>;

  /** Validate shipment - configId được truyền trong payload */
  validateShipment?(payload: ValidateShipmentPayload): Promise<ValidateShipmentResult>;
}
