import { Injectable } from "@nestjs/common";
import { GHNClient } from "../ghn.client";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { CreateOrderMapper } from "../mappers/create-order.mapper";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CreateOrderUseCase {
  constructor(private client: GHNClient) {}

  async execute(input: CreateOrderDto): Promise<ShipmentResult> {
    const payload = CreateOrderMapper.toGHN(input);

    const response = await this.client.post(
      "/shiip/public-api/v2/shipping-order/create",
      payload,
      input.token || "",
      input.shopId,
    );

    // Map response từ GHN sang ShipmentResult
    if (response.code === 200 && response.data?.order_code) {
      return {
        trackingCode: response.data.order_code,
        fee: response.data.total_fee,
        raw: response,
      };
    }

    throw new Error(
      response.message || response.code_message || "Failed to create shipment in GHN",
    );
  }
}

