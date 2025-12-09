import { Injectable } from "@nestjs/common";
import { ConfigResult } from "src/application/shipping/ports/shipping-provider.port";
import { SPXClient } from "../spx.client";

@Injectable()
export class GetConfigUseCase {
  constructor(
    private client: SPXClient,
  ) {}

  async execute(input: { token: string }): Promise<ConfigResult> {
    throw new Error("SPX getConfig not yet implemented");
  }
}

