import { Injectable } from "@nestjs/common";
import { ViettelPostClient } from "../viettel-post.client";
import { CalculateFeeDto } from "../dtos/calculate-fee.dto";
import { FeeResult } from "src/application/shipping/ports/shipping-provider.port";

@Injectable()
export class CalculateFeeUseCase {
  constructor(private client: ViettelPostClient) {}

  async execute(input: CalculateFeeDto): Promise<FeeResult> {
    // TODO: Implement ViettelPost calculate fee API
    // Placeholder implementation
    const response = await this.client.post(
      "/api/v2/shipping-fee",
      {
        fromProvince: input.fromProvince,
        fromDistrict: input.fromDistrict,
        fromWard: input.fromWard,
        toProvince: input.toProvince,
        toDistrict: input.toDistrict,
        toWard: input.toWard,
        weight: input.weight,
        codAmount: input.codAmount || 0,
      },
      input.token || "",
    );

    return {
      fee: response.data?.fee || 0,
      raw: response,
    };
  }
}

