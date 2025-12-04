import { Injectable, Inject } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import { CancelResult, CancelShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class CancelOrderUseCase {
  constructor(
    private client: GHTKClient,
    @Inject(IntegrationConfigRepositoryToken)
    private configRepository: IIntegrationConfigRepository,
  ) {}

  async execute(payload: CancelShipmentPayload): Promise<CancelResult> {
    // 1. Get config using configId
    const config = await this.configRepository.findById(payload.configId);
    if (!config) {
      throw new Error(`Integration config with id ${payload.configId} not found`);
    }

    // 2. Extract token from config
    const token = config.config?.token;
    if (!token) {
      throw new Error("GHTK token is required in config");
    }

    // 3. Call GHTK API with tracking code
    const response = await this.client.post(
      "/services/shipment/cancel",
      { order_id: payload.trackingCode },
      token,
    );

    return {
      success: response.success === true,
      raw: response,
    };
  }
}
