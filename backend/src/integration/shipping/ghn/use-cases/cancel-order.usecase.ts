import { Injectable } from "@nestjs/common";
import { GHNClient } from "../ghn.client";
import { CancelOrderDto } from "../dtos/cancel-order.dto";
import { CancelResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CancelOrderUseCase {
  constructor(private client: GHNClient) {}

  async execute(input: CancelOrderDto): Promise<CancelResult> {
    const response = await this.client.post(
      "/shiip/public-api/v2/switch-status/cancel",
      { order_codes: [input.orderCode] },
      input.token || "",
      input.shopId,
    );

    return {
      success: response.code === 200,
      raw: response,
    };
  }
}

