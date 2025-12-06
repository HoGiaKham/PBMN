import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import {
  CancelResult,
  CreateShipmentPayload,
  FeeResult,
  ShipmentResult,
  ShippingProviderPort,
  TrackingResult,
  CalculateFeePayload,
  GetTrackingStatusPayload,
  CancelShipmentPayload,
  UpdateShipmentPayload,
  UpdateShipmentResult,
  GetConfigPayload,
  ConfigResult,
} from "../ports/shipping-provider.port";

/**
 * Adapter để wrap provider và inject config từ database
 * Không phải Injectable vì được tạo động bởi factory
 */
export class ConfigurableShippingProviderAdapter implements ShippingProviderPort {
  readonly code: string;

  constructor(
    private readonly baseProvider: ShippingProviderPort,
    private readonly configRepository: IIntegrationConfigRepository,
  ) {
    this.code = baseProvider.code;
  }

  /**
   * Lấy config từ database theo ID
   */
  private async getConfigFromDatabase(configId: string): Promise<IntegrationConfigEntity | null> {
    return this.configRepository.findById(configId);
  }

  async createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult> {
    // Base provider sẽ nhận payload và tự xử lý config
    return this.baseProvider.createShipment(payload);
  }

  async updateShipment(payload: UpdateShipmentPayload): Promise<UpdateShipmentResult> {
    if (!this.baseProvider.updateShipment) {
      return { 
        success: false, 
        trackingCode: payload.trackingCode 
      };
    }
    return this.baseProvider.updateShipment(payload);
  }

  async getTrackingStatus(payload: GetTrackingStatusPayload): Promise<TrackingResult> {
    if (!this.baseProvider.getTrackingStatus) {
      return { status: "unknown" };
    }
    return this.baseProvider.getTrackingStatus(payload);
  }

  async cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult> {
    if (!this.baseProvider.cancelShipment) {
      return { success: false };
    }
    return this.baseProvider.cancelShipment(payload);
  }

  async calculateFee(payload: CalculateFeePayload): Promise<FeeResult> {
    if (!this.baseProvider.calculateFee) {
      return { fee: 0 };
    }
    return this.baseProvider.calculateFee(payload);
  }

  async getConfig(payload: GetConfigPayload): Promise<ConfigResult> {
    if (!this.baseProvider.getConfig) {
      return { message: "Provider does not support config fetching" };
    }
    return this.baseProvider.getConfig(payload);
  }
}

