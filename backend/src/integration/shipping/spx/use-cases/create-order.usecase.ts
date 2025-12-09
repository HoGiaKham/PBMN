import { Injectable } from "@nestjs/common";
import { ShipmentResult } from "src/application/shipping/ports/shipping-provider.port";
import { CreateShipmentPayload } from "src/application/shipping/ports/shipping-provider.port";
import { SPXClient } from "../spx.client";

@Injectable()
export class CreateOrderUseCase {
  constructor(
    private client: SPXClient,
  ) {}

  async execute(input: CreateShipmentPayload<any>): Promise<ShipmentResult> {
    throw new Error("SPX createOrder not yet implemented");
  }
}

