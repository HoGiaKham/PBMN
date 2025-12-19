import { Injectable } from "@nestjs/common";
import { ViettelPostClient } from "../viettel-post.client";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { VTPCreateOrderResponse } from "../dtos/create-order-response.dto";
import { CreateOrderMapper } from "../mappers/create-order.mapper";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";
import { VIETTEL_POST_API_ENDPOINTS } from "../constants/viettel-post-api.constants";

@Injectable()
export class CreateOrderUseCase {
  constructor(private client: ViettelPostClient) {}

  async execute(input: CreateOrderDto): Promise<ShipmentResult> {
    if (!input.providerMetadata?.token) {
      throw new Error("ViettelPost token is required in providerMetadata");
    }

    // Validate pick address provider IDs (required for ViettelPost)
    if (
      !input.pick.providerProvinceId ||
      !input.pick.providerDistrictId ||
      !input.pick.providerWardId
    ) {
      throw new Error(
        "Pick address provider IDs (providerProvinceId, providerDistrictId, providerWardId) are required for ViettelPost",
      );
    }

    try {
      const payload = CreateOrderMapper.toViettelPost({ ...input });

      // Extract token from providerMetadata
      const token = input.providerMetadata?.token || "";

      const response = (await this.client.post(
        VIETTEL_POST_API_ENDPOINTS.CREATE_ORDER,
        payload,
        token,
      )) as VTPCreateOrderResponse;

      // Check response success
      if (
        response.status === 200 &&
        !response.error &&
        response.data?.ORDER_NUMBER
      ) {
        return {
          trackingCode: response.data.ORDER_NUMBER,
          fee: response.data.MONEY_TOTAL_FEE,
          estimatedDeliveryTime: response.data.KPI_HT,
          raw: response,
        };
      }

      // Handle error response
      throw new Error(
        response.message || "Failed to create order with ViettelPost",
      );
    } catch (error) {
      console.error("error", error);
      throw error;
    }
  }
}
