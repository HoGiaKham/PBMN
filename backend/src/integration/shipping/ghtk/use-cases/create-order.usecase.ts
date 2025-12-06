import { Injectable } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { CreateOrderMapper } from "../mappers/create-order.mapper";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";
import { GHTK_API_ENDPOINTS } from "../constants/ghtk-api.constants";

@Injectable()
export class CreateOrderUseCase {
  constructor(
    private client: GHTKClient,
  ) {}

  async execute(input: CreateOrderDto): Promise<ShipmentResult> {
    // Validate required metadata
    if (!input.providerMetadata?.token) {
      throw new Error("GHTK token is required in providerMetadata");
    }

    // Map payload - GHTK sử dụng names (tên) cho addresses
    // providerProvinceId, providerDistrictId, providerWardId từ frontend đã là names
    const payload = CreateOrderMapper.toGHTK({
      ...input,
      customerProvinceName: input.customer.providerProvinceId,
      customerDistrictName: input.customer.providerDistrictId,
      customerWardName: input.customer.providerWardId,
      pickProvinceName: input.pick.province,
      pickDistrictName: input.pick.district,
      pickWardName: input.pick.ward,
    });

    const response = await this.client.post(
      `${GHTK_API_ENDPOINTS.CREATE_ORDER}/?ver=1.5`,
      payload,
      input.providerMetadata.token,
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
