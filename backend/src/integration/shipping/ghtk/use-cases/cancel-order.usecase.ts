import { Injectable, Inject } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import {
  CancelResult,
  CancelShipmentPayload,
} from "src/application/shipping/ports/shipping-provider.port";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { GHTK_API_ENDPOINTS } from "../constants/ghtk-api.constants";
import { GHTKConfig } from "src/domains/integration-config/domain/types/integration-config.types";

@Injectable()
export class CancelOrderUseCase {
  constructor(
    private client: GHTKClient,
    @Inject(IntegrationConfigRepositoryToken)
    private configRepository: IIntegrationConfigRepository,
  ) { }

  async execute(payload: CancelShipmentPayload): Promise<CancelResult> {
    // 1. Get config using configId
    const integrationConfig = await this.configRepository.findById(
      payload.configId,
    );
    if (!integrationConfig) {
      throw new Error(
        `Integration config with id ${payload.configId} not found`,
      );
    }

    const config = integrationConfig.config as GHTKConfig;

    // 2. Extract token from config
    const partnerCode = config.partnerCode;
    const token = config.token;

    if (!partnerCode || !token) {
      throw new Error("Partner code and token are required");
    }

    // 3. Call GHTK API with tracking code
    const response = await this.client.request({
      url: `${GHTK_API_ENDPOINTS.CANCEL_ORDER}/${payload.trackingCode}`,
      method: "POST",
      body: {},
      metadata: { token, partnerCode },
    });

    return {
      success: response.success === true,
      raw: response,
    };
  }
}
