import { Injectable } from "@nestjs/common";
import { FeeResult, CalculateFeePayload } from "src/application/shipping/ports/shipping-provider.port";
import { SPXClient } from "../spx.client";

@Injectable()
export class CalculateFeeUseCase {
  constructor(
    private client: SPXClient,
  ) {}

  async execute(input: CalculateFeePayload): Promise<FeeResult> {
    throw new Error("SPX calculateFee not yet implemented");
  }
}

