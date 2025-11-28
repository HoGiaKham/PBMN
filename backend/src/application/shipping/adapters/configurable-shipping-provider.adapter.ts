import {
  CreateShipmentPayload,
  ShipmentResult,
  TrackingResult,
  CancelResult,
  FeeResult,
  ShippingProviderPort,
} from "../ports/shipping-provider.port";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { FindActiveIntegrationConfigsUseCase } from "src/domains/integration-config/application/use-cases/find-active-integration-configs.usecase";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";

/**
 * Map ShippingProvider enum to IntegrationProvider enum
 */
const ShippingProviderToIntegrationProviderMap: Record<ShippingProvider, IntegrationProvider> = {
  [ShippingProvider.GHN]: IntegrationProvider.GHN,
  [ShippingProvider.GHTK]: IntegrationProvider.GHTK,
  [ShippingProvider.VIETTEL_POST]: IntegrationProvider.VIETTEL_POST,
};

/**
 * Adapter để wrap provider và inject config từ database
 * Không phải Injectable vì được tạo động bởi factory
 */
export class ConfigurableShippingProviderAdapter implements ShippingProviderPort {
  readonly code: string;

  constructor(
    private readonly baseProvider: ShippingProviderPort,
    private readonly findActiveConfigs: FindActiveIntegrationConfigsUseCase,
    private readonly providerEnum: ShippingProvider,
  ) {
    this.code = baseProvider.code;
  }

  /**
   * Lấy config từ database (đã được cache)
   * Ưu tiên config có priority cao nhất
   */
  private async getConfig(): Promise<IntegrationConfigEntity | null> {
    // Convert ShippingProvider to IntegrationProvider
    const integrationProvider = ShippingProviderToIntegrationProviderMap[this.providerEnum];
    if (!integrationProvider) {
      return null;
    }

    const configs = await this.findActiveConfigs.execute(integrationProvider);
    if (configs.length === 0) {
      return null;
    }
    // Return config with highest priority (already ordered by repository)
    return configs[0];
  }

  /**
   * Merge config từ database vào payload
   */
  private async enrichPayload<T extends { token?: string; clientSource?: string }>(
    payload: T,
  ): Promise<T> {
    const config = await this.getConfig();
    if (!config) {
      // If no config found, use payload as-is (may use env vars as fallback)
      return payload;
    }

    return {
      ...payload,
      token: payload.token || config.config.token,
      clientSource: payload.clientSource || config.config.clientSource,
      ...config.config, // Merge all config fields
    };
  }

  async createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult> {
    const enrichedPayload = await this.enrichPayload(payload);
    return this.baseProvider.createShipment(enrichedPayload);
  }

  async getTrackingStatus(
    trackingCode: string,
    options?: any,
  ): Promise<TrackingResult> {
    const enrichedOptions = await this.enrichPayload(options || {});
    return this.baseProvider.getTrackingStatus?.(trackingCode, enrichedOptions) || {
      status: "unknown",
    };
  }

  async cancelShipment(
    trackingCode: string,
    options?: any,
  ): Promise<CancelResult> {
    const enrichedOptions = await this.enrichPayload(options || {});
    return this.baseProvider.cancelShipment?.(trackingCode, enrichedOptions) || {
      success: false,
    };
  }

  async calculateFee(payload: any): Promise<FeeResult> {
    const enrichedPayload = await this.enrichPayload(payload);
    return this.baseProvider.calculateFee?.(enrichedPayload) || {
      fee: 0,
    };
  }
}

