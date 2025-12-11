import { Injectable } from "@nestjs/common";
import { GHNClient } from "../ghn.client";
import { CalculateFeeDto } from "../dtos/calculate-fee.dto";
import { FeeResult } from "src/application/shipping/ports/shipping-provider.port";
import { CalculateOrderMapper } from "../mappers/calculate-order.mapper";
import { GHN_API_ENDPOINTS } from "../constants/ghn-api.constants";

@Injectable()
export class CalculateFeeUseCase {
  constructor(private client: GHNClient) {}

  async execute(input: CalculateFeeDto): Promise<FeeResult> {
    // Sử dụng mapper để convert payload sang format GHN API
    const payload = CalculateOrderMapper.toGHNCalculateFee(input);

    const response = await this.client.post(
      GHN_API_ENDPOINTS.CALCULATE_FEE,
      payload,
      { token: input.token!, shopId: input.shopId! },
    );

    if (response.code === 200 && response.data?.total) {
      return {
        fee: response.data.total,
        raw: response,
      };
    }

    throw new Error(
      response.message ||
        response.code_message ||
        "Failed to calculate fee from GHN",
    );
  }
}
