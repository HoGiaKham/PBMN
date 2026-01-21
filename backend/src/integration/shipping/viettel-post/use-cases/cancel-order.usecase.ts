import { Injectable, Inject } from "@nestjs/common";
import { ViettelPostClient } from "../viettel-post.client";
import {
  CancelResult,
  CancelShipmentPayload,
} from "src/application/shipping/ports/shipping-provider.port";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { VIETTEL_POST_API_ENDPOINTS } from "../constants/viettel-post-api.constants";
import { ViettelPostConfig } from "src/domains/integration-config/domain/types/integration-config.types";

@Injectable()
export class CancelOrderUseCase {
  constructor(
    private client: ViettelPostClient,
    @Inject(IntegrationConfigRepositoryToken)
    private configRepository: IIntegrationConfigRepository,
  ) { }

  // 1. Confirm order
  // 2. Confirm return shipping
  // 3. Delivery again
  // 4. Cancel order
  // 5. Get back order (re-order)
  // 11. Delete canceled order

  async execute(input: CancelShipmentPayload): Promise<CancelResult> {
    if (!input.trackingCode) {
      throw new Error("Tracking code is required in input");
    }

    // 1. Get config using configId
    const integration = await this.configRepository.findById(input.configId);
    if (!integration) {
      throw new Error(`Integration config with id ${input.configId} not found`);
    }

    const config = integration.config as ViettelPostConfig;

    // 2. Extract token from config
    const token = config?.token;
    if (!token) {
      throw new Error("ViettelPost token is required in config");
    }

    const payload = {
      TYPE: 4,
      ORDER_NUMBER: input.trackingCode,
      NOTE: "Ghi chú",
    };

    // 3. Call ViettelPost API with tracking code
    // TODO: Implement ViettelPost cancel order API
    const response = await this.client.post(
      VIETTEL_POST_API_ENDPOINTS.CANCEL_ORDER,
      payload,
      token,
    );

    return {
      success: response.status === 200 && response.error === false,
      raw: response,
    };
  }
}
