import { Injectable } from "@nestjs/common";
import { ViettelPostClient } from "../viettel-post.client";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { CreateOrderMapper } from "../mappers/create-order.mapper";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CreateOrderUseCase {
  constructor(private client: ViettelPostClient) {}

  async execute(input: CreateOrderDto): Promise<ShipmentResult> {
    const payload = CreateOrderMapper.toViettelPost(input);

    const response = await this.client.post(
      "/api/v2/orders",
      payload,
      input.token || "",
    );

    // Map response từ ViettelPost sang ShipmentResult
    if (response.success && response.data?.orderCode) {
      return {
        trackingCode: response.data.orderCode,
        fee: response.data.fee,
        raw: response,
      };
    }

    throw new Error(
      response.message || "Failed to create order with ViettelPost",
    );
  }
}

