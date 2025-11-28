import { Injectable } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import { CancelOrderDto } from "../dtos/cancel-order.dto";
import { CancelResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CancelOrderUseCase {
  constructor(private client: GHTKClient) {}

  async execute(input: CancelOrderDto): Promise<CancelResult> {
    const response = await this.client.post(
      "/services/shipment/cancel",
      { order_id: input.orderCode },
      input.token || "",
      input.clientSource || "",
    );

    return {
      success: response.success === true,
      raw: response,
    };
  }
}
