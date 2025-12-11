import { Injectable, Inject } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  CreateShipmentPayload,
  ShipmentResult,
  TrackingResult,
  CancelResult,
  FeeResult,
  ShippingProviderPort,
  GetTrackingStatusPayload,
  CancelShipmentPayload,
  CalculateFeePayload,
  GHTKProviderMetadata,
  PrintLabelPayload,
  PrintLabelResult,
  UpdateShipmentResult,
  ConfigResult,
} from "src/application/shipping/ports/shipping-provider.port";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { GetConfigUseCase } from "./use-cases/get-config.usecase";
import { PrintLabelUseCase } from "./use-cases/print-label.usecase";
import { CalculateFeeDto } from "./dtos/calculate-fee.dto";
import { ShippingProvider } from "src/shared/enums/order.enums";

@Injectable()
export class GHTKShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.GHTK;

  constructor(
    private readonly createOrderUC: CreateOrderUseCase,
    private readonly cancelOrderUC: CancelOrderUseCase,
    private readonly trackingUC: TrackingUseCase,
    private readonly calculateFeeUC: CalculateFeeUseCase,
    private readonly getConfigUC: GetConfigUseCase,
    private readonly printLabelUC: PrintLabelUseCase,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {}

  async createShipment(
    payload: CreateShipmentPayload<GHTKProviderMetadata>,
  ): Promise<ShipmentResult> {
    const token =
      payload.providerMetadata?.token ||
      this.configService.get<string>("GHTK_TOKEN") ||
      "";

    // Enrich payload với metadata - use case sẽ tự map addresses
    return this.createOrderUC.execute({
      ...payload,
      providerMetadata: { token },
    });
  }

  async cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult> {
    return this.cancelOrderUC.execute(payload);
  }

  async getTrackingStatus(
    payload: GetTrackingStatusPayload,
  ): Promise<TrackingResult> {
    const metadata = (payload as any).providerMetadata as
      | GHTKProviderMetadata
      | undefined;
    const token =
      metadata?.token || this.configService.get<string>("GHTK_TOKEN") || "";

    return this.trackingUC.execute({
      orderCode: payload.trackingCode,
      token,
    });
  }

  async calculateFee(payload: CalculateFeePayload): Promise<FeeResult> {
    // Validate required address information
    if (
      !payload.fromProvinceId ||
      !payload.fromDistrictId ||
      !payload.fromWardId
    ) {
      throw new Error(
        "fromProvinceId, fromDistrictId, and fromWardId are required for GHTK calculate fee",
      );
    }
    if (!payload.toProvinceId || !payload.toDistrictId || !payload.toWardId) {
      throw new Error(
        "toProvinceId, toDistrictId, and toWardId are required for GHTK calculate fee",
      );
    }

    // Payload chứa providerAddressId (names cho GHTK)
    // payload.toProvinceId/districtId/wardId có thể là names hoặc IDs
    // Sử dụng trực tiếp cho GHTK
    const fromProvinceName = payload.fromProvinceId || "";
    const fromDistrictName = payload.fromDistrictId || "";
    const fromWardName = payload.fromWardId || "";
    const toProvinceName = payload.toProvinceId || "";
    const toDistrictName = payload.toDistrictId || "";
    const toWardName = payload.toWardId || "";

    // Calculate total weight from items if available
    let totalWeight = payload.weight || 0;
    if (payload.items && payload.items.length > 0) {
      totalWeight = payload.items.reduce(
        (sum, item) => sum + (item.weight || 0) * item.quantity,
        0,
      );
    }

    // Lấy token từ metadata hoặc config
    const metadata = (payload as any).providerMetadata as
      | GHTKProviderMetadata
      | undefined;
    const token =
      metadata?.token || this.configService.get<string>("GHTK_TOKEN") || "";

    // Map to GHTK CalculateFeeDto
    const ghtkPayload: CalculateFeeDto = {
      pickProvince: fromProvinceName,
      pickDistrict: fromDistrictName,
      pickWard: fromWardName,
      province: toProvinceName,
      district: toDistrictName,
      ward: toWardName,
      weight: totalWeight,
      value: payload.insuranceValue || 0,
      transport: "fly", // Default transport
      token,
    };

    return this.calculateFeeUC.execute(ghtkPayload);
  }

  async updateShipment(): Promise<UpdateShipmentResult> {
    // GHTK có thể support update trong tương lai
    throw new Error("GHTK updateShipment not implemented yet");
  }

  async getConfig(payload: {
    configId: string;
    token: string;
  }): Promise<ConfigResult> {
    if (!payload.token) {
      throw new Error("GHTK token is required");
    }
    return this.getConfigUC.execute({ token: payload.token });
  }

  async printLabel(payload: PrintLabelPayload): Promise<PrintLabelResult> {
    return this.printLabelUC.execute(payload);
  }
}
