import { Injectable } from "@nestjs/common";
import { GHTKClient } from "../ghtk.client";
import { CalculateFeeDto } from "../dtos/calculate-fee.dto";
import { FeeResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CalculateFeeUseCase {
  constructor(private client: GHTKClient) { }

  async execute(input: CalculateFeeDto): Promise<FeeResult> {
    const payload = {
      pick_province: input.pickProvince,
      pick_district: input.pickDistrict,
      pick_ward: input.pickWard,
      province: input.province,
      district: input.district,
      ward: input.ward,
      weight: input.weight,
      value: input.value || 0,
      transport: input.transport || "fly",
    };

    const response = await this.client.request({
      url: "/services/shipment/fee",
      method: "POST",
      body: payload,
      metadata: { token: input.token || "" },
    });

    if (response.success && response.fee) {
      return {
        fee: response.fee,
        raw: response,
      };
    }

    throw new Error(
      response.message || "Failed to calculate fee from GHTK",
    );
  }
}

