import { Injectable } from "@nestjs/common";
import { ViettelPostClient } from "../viettel-post.client";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { CreateOrderMapper } from "../mappers/create-order.mapper";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";
import { VIETTEL_POST_API_ENDPOINTS } from "../constants/viettel-post-api.constants";

/**
 * ViettelPost Create Order Response
 */
export interface VTPCreateOrderResponse {
  status: number;
  error: boolean;
  message: string;
  data: {
    ORDER_NUMBER: string;
    MONEY_COLLECTION: number;
    EXCHANGE_WEIGHT: number;
    MONEY_TOTAL: number;
    MONEY_TOTAL_FEE: number;
    MONEY_FEE: number;
    MONEY_COLLECTION_FEE: number;
    MONEY_OTHER_FEE: number;
    MONEY_VAS: number;
    MONEY_VAT: number;
    KPI_HT: number;
    RECEIVER_PROVINCE: number;
    RECEIVER_DISTRICT: number;
    RECEIVER_WARDS: number;
  };
}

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

    const payload = CreateOrderMapper.toViettelPost(input);

    // Extract token from providerMetadata
    const token = input.providerMetadata?.token || "";

    const response = (await this.client.post(
      VIETTEL_POST_API_ENDPOINTS.CREATE_ORDER,
      payload,
      token,
    )) as VTPCreateOrderResponse;

    console.log("response", response);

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
  }
}
