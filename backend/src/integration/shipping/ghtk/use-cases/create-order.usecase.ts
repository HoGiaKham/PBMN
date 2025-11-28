import { Injectable } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { CreateOrderMapper } from "../mappers/create-order.mapper";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CreateOrderUseCase {
  constructor(private client: GHTKClient) {}

  async execute(input: CreateOrderDto): Promise<ShipmentResult> {
    const payload = CreateOrderMapper.toGHTK(input);

    const response = await this.client.post(
      "/services/shipment/order/?ver=1.5",
      payload,
      input.token || "",
      input.clientSource || "",
    );

    // Map response từ GHTK sang ShipmentResult
    if (response.success && response.order?.label) {
      return {
        trackingCode: response.order.label,
        fee: response.order.fee,
        raw: response,
      };
    }

    throw new Error(
      response.message || "Failed to create shipment in GHTK",
    );
  }
}
