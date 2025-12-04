import { Injectable } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import { CreateOrderDto } from "../dtos/create-order.dto";
import { CreateOrderMapper } from "../mappers/create-order.mapper";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CreateOrderUseCase {
  constructor(
    private client: GHTKClient,
  ) {}

  async execute(input: CreateOrderDto): Promise<ShipmentResult> {
    // Frontend gửi providerAddressId (names cho GHTK)
    // input.customer.providerProvinceId = "Hồ Chí Minh"
    // input.customer.providerDistrictId = "Quận 1"
    // input.customer.providerWardId = "Phường Bến Nghé"
    
    const payload = CreateOrderMapper.toGHTK({
      ...input,
      customerProvinceName: input.customer.providerProvinceId || input.customer.provinceId,
      customerDistrictName: input.customer.providerDistrictId || input.customer.districtId,
      customerWardName: input.customer.providerWardId || input.customer.wardId,
      pickProvinceName: input.pick.province,
      pickDistrictName: input.pick.district,
      pickWardName: input.pick.ward,
    });

    // Extract token from providerMetadata
    const token = input.providerMetadata?.token || "";

    const response = await this.client.post(
      "/services/shipment/order/?ver=1.5",
      payload,
      token,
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
