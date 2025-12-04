import { Injectable } from "@nestjs/common";
import { GHNClient } from "../ghn.client";
import { TrackingDto } from "../dtos/tracking.dto";
import { TrackingResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class TrackingUseCase {
  constructor(private client: GHNClient) {}

  async execute(input: TrackingDto): Promise<TrackingResult> {
    // GHN API cần order_code trong query params
    const response = await this.client.get(
      `/shiip/public-api/v2/shipping-order/detail?order_code=${input.orderCode}`,
      { token: input.token!, shopId: input.shopId! },
    );

    // Map response từ GHN sang TrackingResult
    if (response.code === 200 && response.data) {
      return {
        status: response.data.status || "unknown",
        raw: response,
      };
    }

    throw new Error(
      response.message ||
        response.code_message ||
        "Failed to get tracking status from GHN",
    );
  }
}

