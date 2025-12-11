import { Injectable } from "@nestjs/common";
import {
  CalculateFeePayload,
  CancelResult,
  CancelShipmentPayload,
  ConfigResult,
  CreateShipmentPayload,
  FeeResult,
  GetTrackingStatusPayload,
  PrintLabelPayload,
  PrintLabelResult,
  ShipmentResult,
  ShippingProviderPort,
  TrackingResult,
} from "src/application/shipping/ports/shipping-provider.port";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { GetConfigUseCase } from "./use-cases/get-config.usecase";
import { PrintLabelUseCase } from "./use-cases/print-label.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";

@Injectable()
export class SPXShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.SPX;

  constructor(
    private readonly createOrderUC: CreateOrderUseCase,
    private readonly cancelOrderUC: CancelOrderUseCase,
    private readonly trackingUC: TrackingUseCase,
    private readonly calculateFeeUC: CalculateFeeUseCase,
    private readonly getConfigUC: GetConfigUseCase,
    private readonly printLabelUC: PrintLabelUseCase,
  ) {}

  async createShipment(
    payload: CreateShipmentPayload<any>,
  ): Promise<ShipmentResult> {
    return this.createOrderUC.execute(payload);
  }

  async getTrackingStatus(
    payload: GetTrackingStatusPayload,
  ): Promise<TrackingResult> {
    return this.trackingUC.execute(payload);
  }

  async cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult> {
    return this.cancelOrderUC.execute(payload);
  }

  async calculateFee(payload: CalculateFeePayload): Promise<FeeResult> {
    return this.calculateFeeUC.execute(payload);
  }

  async getConfig(payload: any): Promise<ConfigResult> {
    return this.getConfigUC.execute(payload);
  }

  async printLabel(payload: PrintLabelPayload): Promise<PrintLabelResult> {
    return this.printLabelUC.execute(payload);
  }
}
