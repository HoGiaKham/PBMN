import { Injectable, Inject } from "@nestjs/common";
import {
  CalculateFeePayload,
  CancelResult,
  CancelShipmentPayload,
  ConfigResult,
  CreateShipmentPayload,
  FeeResult,
  GetTrackingStatusPayload,
  GHNProviderMetadata,
  PrintLabelPayload,
  PrintLabelResult,
  ShipmentResult,
  ShippingProviderPort,
  TrackingResult,
  UpdateShipmentResult,
} from "src/application/shipping/ports/shipping-provider.port";
import { hasItems } from "src/common/helper/array.helper";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { CalculateFeeDto } from "./dtos/calculate-fee.dto";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { GetConfigUseCase } from "./use-cases/get-config.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { PrintLabelUseCase } from "./use-cases/print-label.usecase";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";

@Injectable()
export class GHNShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.GHN;

  constructor(
    private readonly createOrderUC: CreateOrderUseCase,
    private readonly cancelOrderUC: CancelOrderUseCase,
    private readonly trackingUC: TrackingUseCase,
    private readonly calculateFeeUC: CalculateFeeUseCase,
    private readonly getConfigUC: GetConfigUseCase,
    private readonly printLabelUC: PrintLabelUseCase,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly configRepository: IIntegrationConfigRepository,
  ) {}

  async createShipment(
    payload: CreateShipmentPayload<GHNProviderMetadata>,
  ): Promise<ShipmentResult> {
    return this.createOrderUC.execute(payload);
  }

  async getTrackingStatus(
    payload: GetTrackingStatusPayload,
  ): Promise<TrackingResult> {
    const metadata = (payload as any).providerMetadata as GHNProviderMetadata;

    if (!metadata?.token) {
      throw new Error("GHN token is required in providerMetadata");
    }

    return this.trackingUC.execute({
      orderCode: payload.trackingCode,
      token: metadata.token,
      shopId: metadata.shopId,
    });
  }

  async cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult> {
    return this.cancelOrderUC.execute(payload);
  }

  async calculateFee(payload: CalculateFeePayload): Promise<FeeResult> {
    // Map payload từ DTO chung sang format GHN
    let fromDistrictId: number | undefined;
    let fromWardCode: string | undefined;
    let toDistrictId: number | undefined;
    let toWardCode: string | undefined;

    // Xử lý địa chỉ nguồn (FROM)
    // Payload đã chứa providerAddressId từ frontend, lấy trực tiếp
    if (payload.fromDistrictId && payload.fromWardId) {
      fromDistrictId = parseInt(String(payload.fromDistrictId)) || undefined;
      fromWardCode = payload.fromWardId;
    } else if (payload.fromDistrictIdProvider && payload.fromWardCodeProvider) {
      // Fallback: Sử dụng GHN IDs trực tiếp nếu có
      fromDistrictId =
        typeof payload.fromDistrictIdProvider === "number"
          ? payload.fromDistrictIdProvider
          : parseInt(String(payload.fromDistrictIdProvider)) || undefined;
      fromWardCode = payload.fromWardCodeProvider;
    }

    // Xử lý địa chỉ đích (TO)
    // Payload đã chứa providerAddressId từ frontend, lấy trực tiếp
    if (payload.toDistrictId && payload.toWardId) {
      toDistrictId = parseInt(String(payload.toDistrictId)) || undefined;
      toWardCode = payload.toWardId;
    } else if (payload.toDistrictIdProvider && payload.toWardCodeProvider) {
      // Fallback: Sử dụng GHN IDs trực tiếp nếu có
      toDistrictId =
        typeof payload.toDistrictIdProvider === "number"
          ? payload.toDistrictIdProvider
          : parseInt(String(payload.toDistrictIdProvider)) || undefined;
      toWardCode = payload.toWardCodeProvider;
    }

    // Validate required fields
    if (!fromDistrictId || !fromWardCode || !toDistrictId || !toWardCode) {
      throw new Error(
        "Missing required address information. Please provide either internal address IDs or provider IDs.",
      );
    }

    // Tính weight từ items nếu có, nếu không dùng weight trực tiếp
    let totalWeight = payload.weight || 0;
    if (hasItems(payload.items)) {
      totalWeight = payload.items.reduce(
        (sum, item) => sum + (item.weight || 0) * item.quantity,
        0,
      );
    }

    // Get metadata
    const metadata = (payload as any).providerMetadata as GHNProviderMetadata;

    if (!metadata?.token) {
      throw new Error("GHN token is required in providerMetadata");
    }

    // Tạo payload cho GHN calculate fee
    const ghnPayload: CalculateFeeDto = {
      fromDistrictId,
      fromWardCode,
      toDistrictId,
      toWardCode,
      weight: totalWeight,
      serviceId: payload.serviceId,
      insuranceValue: payload.insuranceValue,
      codFailedAmount: payload.codFailedAmount,
      coupon: payload.coupon,
      height: payload.height || 20,
      length: payload.length || 20,
      width: payload.width || 20,
      items: hasItems(payload.items)
        ? payload.items.map((item) => ({
            title: item.name, // CalculateFeePayload uses name, convert to title for CalculateFeeDto
            quantity: item.quantity,
            height: item.height || 20,
            weight: item.weight || 0,
            length: item.length || 20,
            width: item.width || 20,
          }))
        : [],
      token: metadata.token,
      shopId: metadata.shopId,
    };

    return this.calculateFeeUC.execute(ghnPayload);
  }

  async updateShipment(): Promise<UpdateShipmentResult> {
    // GHN có thể support update trong tương lai
    throw new Error("GHN updateShipment not implemented yet");
  }

  async getConfig(payload: any): Promise<ConfigResult> {
    // For getConfig, we use the token directly from the payload
    // This is used when setting up initial configuration
    return this.getConfigUC.execute({ token: payload.token });
  }

  async printLabel(payload: PrintLabelPayload): Promise<PrintLabelResult> {
    return this.printLabelUC.execute(payload);
  }
}
