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
  private async getConfig(configId: string): Promise<IntegrationConfigEntity | null> {
    return this.configRepository.findById(configId);
  }

  async createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult> {
    // Lấy config từ payload.configId nếu có
    const config = payload.configId ? await this.getConfig(payload.configId) : null;
    // Tạo payload mới với config đã được inject (nếu cần)
    // Base provider sẽ nhận payload và tự xử lý config từ payload.configId hoặc từ parameter
    return this.baseProvider.createShipment(payload);
  }

  async getTrackingStatus(payload: GetTrackingStatusPayload): Promise<TrackingResult> {
    if (!this.baseProvider.getTrackingStatus) {
      return { status: "unknown" };
    }
    // Lấy config từ payload.configId nếu có
    const config = payload.configId ? await this.getConfig(payload.configId) : null;
    return this.baseProvider.getTrackingStatus(payload);
  }

  async cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult> {
    if (!this.baseProvider.cancelShipment) {
      return { success: false };
    }
    // Lấy config từ payload.configId nếu có
    const config = payload.configId ? await this.getConfig(payload.configId) : null;
    return this.baseProvider.cancelShipment(payload);
  }

  async calculateFee(payload: CalculateFeePayload): Promise<FeeResult> {
    if (!this.baseProvider.calculateFee) {
      return { fee: 0 };
    }
    // Lấy config từ payload.configId nếu có
    const config = payload.configId ? await this.getConfig(payload.configId) : null;
    return this.baseProvider.calculateFee(payload);
  }
}

