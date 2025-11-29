import { Injectable } from "@nestjs/common";
import { ViettelPostClient } from "../viettel-post.client";
import { TrackingDto } from "../dtos/tracking.dto";
import { TrackingResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class TrackingUseCase {
  constructor(private client: ViettelPostClient) {}

  async execute(input: TrackingDto): Promise<TrackingResult> {
    // TODO: Implement ViettelPost tracking API
    // Placeholder implementation
    const response = await this.client.get(
      `/api/v2/orders/${input.orderCode}/tracking`,
      input.token || "",
    );

    return {
      status: response.data?.status || "unknown",
      raw: response,
    };
  }
}

