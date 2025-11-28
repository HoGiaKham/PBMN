import { Injectable } from "@nestjs/common";
import { GHNClient } from "../ghn.client";
import { CalculateFeeDto } from "../dtos/calculate-fee.dto";
import { FeeResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CalculateFeeUseCase {
  constructor(private client: GHNClient) {}

  async execute(input: CalculateFeeDto): Promise<FeeResult> {
    const payload = {
      from_district_id: input.fromDistrictId,
      from_ward_code: input.fromWardCode,
      to_district_id: input.toDistrictId,
      to_ward_code: input.toWardCode,
      weight: input.weight,
      service_type_id: input.serviceTypeId,
      service_id: input.serviceId,
      insurance_value: input.insuranceValue || 0,
      coupon: input.coupon,
    };

    const response = await this.client.post(
      "/shiip/public-api/v2/shipping-order/fee",
      payload,
      input.token || "",
      input.shopId,
    );

    if (response.code === 200 && response.data?.total) {
      return {
        fee: response.data.total,
        raw: response,
      };
    }

    throw new Error(
      response.message || response.code_message || "Failed to calculate fee from GHN",
    );
  }
}

