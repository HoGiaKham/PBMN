import { Injectable } from "@nestjs/common";
import { CancelResult, CancelShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { SPXClient } from "../spx.client";

@Injectable()
export class CancelOrderUseCase {
  constructor(
    private client: SPXClient,
  ) {}

  async execute(input: CancelShipmentPayload): Promise<CancelResult> {
    throw new Error("SPX cancelOrder not yet implemented");
  }
}

