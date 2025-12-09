import { Injectable } from "@nestjs/common";
import { TrackingResult, GetTrackingStatusPayload } from "src/application/shipping/ports/shipping-provider.port";
import { SPXClient } from "../spx.client";

@Injectable()
export class TrackingUseCase {
  constructor(
    private client: SPXClient,
  ) {}

  async execute(input: GetTrackingStatusPayload): Promise<TrackingResult> {
    throw new Error("SPX tracking not yet implemented");
  }
}

