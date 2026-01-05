import { Injectable } from "@nestjs/common";
import { ValidateShipmentPayload } from "src/application/shipping/ports/payloads/validate-shipment.payload";
import { ValidateShipmentResult } from "src/application/shipping/ports/results/validate-shipment.result";
import { ViettelPostClient } from "../viettel-post.client";
import { VIETTEL_POST_API_ENDPOINTS } from "../constants/viettel-post-api.constants";

@Injectable()
export class ValidateShipmentUseCase {
  constructor(private client: ViettelPostClient) {}

  async execute(input: ValidateShipmentPayload): Promise<ValidateShipmentResult> {
    if (!input.username || !input.password) {
      throw new Error("ViettelPost username and password are required");
    }

    const response = await this.client.post(
      VIETTEL_POST_API_ENDPOINTS.VALIDATE_SHIPMENT,
      {
        USERNAME: input.username,
        PASSWORD: input.password, 
      },  
    );
    
    if(response.status !== 200 || response.error) {
      throw new Error(response.message);
    }

    return {
      success: true,
      token: response?.data?.token,
    };
  }
}
