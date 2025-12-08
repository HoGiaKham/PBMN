import { Injectable } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import { TrackingDto } from "../dtos/tracking.dto";
import { TrackingResult } from "src/application/shipping/ports/shipping-provider.port";
import { GHTK_API_ENDPOINTS } from "../constants/ghtk-api.constants";

@Injectable()
export class TrackingUseCase {
  constructor(private client: GHTKClient) { }

  async execute(input: TrackingDto): Promise<TrackingResult> {
    const response = await this.client.request({
      url: `${GHTK_API_ENDPOINTS.TRACKING}${input.orderCode}`,
      method: "GET",
      metadata: { token: input.token || "" },
    });

    // Map response từ GHTK sang TrackingResult
    if (response.success && response.order?.status) {
      return {
        status: response.order.status,
        raw: response,
      };
    }

    throw new Error(
      response.message || "Failed to get tracking status from GHTK",
    );
  }
}
