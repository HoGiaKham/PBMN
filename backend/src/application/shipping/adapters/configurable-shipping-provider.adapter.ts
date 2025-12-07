import {
  CalculateFeePayload,
  CancelResult,
  CancelShipmentPayload,
  ConfigResult,
  CreateShipmentPayload,
  FeeResult,
  GetConfigPayload,
  GetTrackingStatusPayload,
  ShipmentResult,
  ShippingProviderPort,
  TrackingResult,
  UpdateShipmentPayload,
  UpdateShipmentResult,
} from "../ports/shipping-provider.port";

/**
 * Adapter để wrap provider và inject config từ database
 * Không phải Injectable vì được tạo động bởi factory
 */
export class ConfigurableShippingProviderAdapter implements ShippingProviderPort {
  readonly code: string;

  constructor(
    private readonly baseProvider: ShippingProviderPort, 
  ) {
    this.code = baseProvider.code;
  } 

  async createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult> {
    console.warn(`[${this.code}] createShipment`);
    // Base provider sẽ nhận payload và tự xử lý config
    return this.baseProvider.createShipment(payload);
  }

  async updateShipment(payload: UpdateShipmentPayload): Promise<UpdateShipmentResult> {
    console.warn(`[${this.code}] updateShipment`);
    if (!this.baseProvider.updateShipment) {
      return { 
        success: false, 
        trackingCode: payload.trackingCode 
      };
    }
    return this.baseProvider.updateShipment(payload);
  }

  async getTrackingStatus(payload: GetTrackingStatusPayload): Promise<TrackingResult> {
    console.warn(`[${this.code}] getTrackingStatus`);
    if (!this.baseProvider.getTrackingStatus) {
      return { status: "unknown" };
    }
    return this.baseProvider.getTrackingStatus(payload);
  }

  async cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult> {
    console.warn(`[${this.code}] cancelShipment`);
    if (!this.baseProvider.cancelShipment) {
      return { success: false };
    }
    return this.baseProvider.cancelShipment(payload);
  }

  async calculateFee(payload: CalculateFeePayload): Promise<FeeResult> {
    console.warn(`[${this.code}] calculateFee`);
    if (!this.baseProvider.calculateFee) {
      return { fee: 0 };
    }
    return this.baseProvider.calculateFee(payload);
  }

  async getConfig(payload: GetConfigPayload): Promise<ConfigResult> {
    console.warn(`[${this.code}] getConfig`);
    if (!this.baseProvider.getConfig) {
      return { message: "Provider does not support config fetching" };
    }
    return this.baseProvider.getConfig(payload);
  }
}

