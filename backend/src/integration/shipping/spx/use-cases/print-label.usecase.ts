import { Injectable } from "@nestjs/common";
import { PrintLabelResult, PrintLabelPayload } from "src/application/shipping/ports/shipping-provider.port";
import { SPXClient } from "../spx.client";

@Injectable()
export class PrintLabelUseCase {
  constructor(
    private client: SPXClient,
  ) {}

  async execute(input: PrintLabelPayload): Promise<PrintLabelResult> {
    throw new Error("SPX printLabel not yet implemented");
  }
}

