import { Injectable } from "@nestjs/common";
import { ViettelPostClient } from "../viettel-post.client";
import { CancelOrderDto } from "../dtos/cancel-order.dto";
import { CancelResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CancelOrderUseCase {
  constructor(private client: ViettelPostClient) {}

  async execute(input: CancelOrderDto): Promise<CancelResult> {
    // TODO: Implement ViettelPost cancel order API
    // Placeholder implementation
    const response = await this.client.post(
      `/api/v2/orders/${input.orderCode}/cancel`,
      {},
      input.token || "",
    );

    return {
      success: response.success === true,
      raw: response,
    };
  }
}

