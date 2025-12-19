import { Injectable } from "@nestjs/common";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";
import { GHN_API_ENDPOINTS } from "../constants/ghn-api.constants";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { GHNClient } from "../ghn.client";
import { CreateOrderMapper } from "../mappers/create-order.mapper";

@Injectable()
export class CreateOrderUseCase {
  constructor(private client: GHNClient) {}

  async execute(input: CreateOrderDto): Promise<ShipmentResult> {
    // Validate required metadata
    if (!input.providerMetadata?.token) {
      throw new Error("GHN token is required in providerMetadata");
    }

    if (!input.providerMetadata?.shopId) {
      throw new Error("GHN shopId is required in providerMetadata");
    }

    try {
      const payload = CreateOrderMapper.toGHN({ ...input });

      const response = await this.client.post(
        GHN_API_ENDPOINTS.CREATE_ORDER,
        payload,
        input.providerMetadata,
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
        response.message ||
          response.code_message ||
          "Failed to create shipment in GHN",
      );
    } catch (error) {
      console.error("error", error);
      throw error;
    }
  }
}
