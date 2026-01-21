import { Injectable, Inject } from "@nestjs/common";
import { GHNClient } from "../ghn.client";
import {
  CancelResult,
  CancelShipmentPayload,
} from "src/application/shipping/ports/shipping-provider.port";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { GHN_API_ENDPOINTS } from "../constants/ghn-api.constants";
import { ShippingConfigData } from "src/domains/integration-config/domain/types/integration-config.types";

@Injectable()
export class CancelOrderUseCase {
  constructor(
    private client: GHNClient,
    @Inject(IntegrationConfigRepositoryToken)
    private configRepository: IIntegrationConfigRepository,
  ) { }

  async execute(payload: CancelShipmentPayload): Promise<CancelResult> {
    // 1. Get config using configId
    const integration = await this.configRepository.findById(payload.configId);
    if (!integration) {
      throw new Error(
        `Integration config with id ${payload.configId} not found`,
      );
    }

    const config = integration.config as ShippingConfigData;

    // 2. Extract token from config
    const token = config?.token;
    if (!token) {
      throw new Error("GHN token is required in config");
    }

    // 3. Extract and validate shopId from metadata
    const shopId = payload.metadata?.shopId;
    if (!shopId) {
      throw new Error(
        "Shop ID is required in shipment metadata for GHN cancellation",
      );
    }

    // 4. Call GHN API with tracking code
    const response = await this.client.post(
      GHN_API_ENDPOINTS.CANCEL_ORDER,
      { order_codes: [payload.trackingCode] },
      { token, shopId },
    );

    return {
      success: response.code === 200,
      raw: response,
    };
  }
}
