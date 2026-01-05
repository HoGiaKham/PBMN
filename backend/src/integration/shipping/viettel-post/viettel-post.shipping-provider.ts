import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { ValidateShipmentPayload } from "src/application/shipping/ports/payloads/validate-shipment.payload";
import { ValidateShipmentResult } from "src/application/shipping/ports/results/validate-shipment.result";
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
  UpdateShipmentResult,
  VTPProviderMetadata,
} from "src/application/shipping/ports/shipping-provider.port";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { GetConfigUseCase } from "./use-cases/get-config.usecase";
import { PrintLabelUseCase } from "./use-cases/print-label.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { ValidateShipmentUseCase } from "./use-cases/validate-shipment.usecase";

@Injectable()
export class ViettelPostShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.VIETTEL_POST;

  constructor(
    private readonly createOrderUC: CreateOrderUseCase,
    private readonly cancelOrderUC: CancelOrderUseCase,
    private readonly trackingUC: TrackingUseCase,
    private readonly calculateFeeUC: CalculateFeeUseCase,
    private readonly getConfigUC: GetConfigUseCase,
    private readonly printLabelUC: PrintLabelUseCase,
    private readonly validateShipmentUC: ValidateShipmentUseCase,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {}

  async createShipment(
    payload: CreateShipmentPayload<VTPProviderMetadata>,
  ): Promise<ShipmentResult> {
    return this.createOrderUC.execute(payload);
  }

  async getTrackingStatus(
    payload: GetTrackingStatusPayload,
  ): Promise<TrackingResult> {
    // Lấy token từ metadata hoặc env
    const metadata = (payload as any).providerMetadata as
      | VTPProviderMetadata
      | undefined;
    const token =
      metadata?.token ||
      this.configService.get<string>("VIETTEL_POST_TOKEN") ||
      "";

    return this.trackingUC.execute({
      orderCode: payload.trackingCode,
      token,
    });
  }

  async cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult> {
    return this.cancelOrderUC.execute(payload);
  }

  async calculateFee(payload: CalculateFeePayload): Promise<FeeResult> {
    // Note: calculateFeeUC sẽ cần được cập nhật để handle CalculateFeePayload
    // Tạm thời giữ nguyên implementation hiện tại
    return this.calculateFeeUC.execute(payload as any);
  }

  async updateShipment(): Promise<UpdateShipmentResult> {
    // ViettelPost có thể support update trong tương lai
    throw new Error("ViettelPost updateShipment not implemented yet");
  }

  async getConfig(payload: {
    configId: string;
    token: string;
  }): Promise<ConfigResult> {
    if (!payload.token) {
      throw new Error("ViettelPost token is required");
    }
    return this.getConfigUC.execute({ token: payload.token });
  }

  async printLabel(payload: PrintLabelPayload): Promise<PrintLabelResult> {
    return this.printLabelUC.execute(payload);
  }
  
  async validateShipment(payload: ValidateShipmentPayload): Promise<ValidateShipmentResult> {
    return this.validateShipmentUC.execute(payload);
  }
}
