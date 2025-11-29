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
} from "src/application/shipping/ports/shipping-provider.port";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";

@Injectable()
export class ViettelPostShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.VIETTEL_POST;

  constructor(
    private readonly createOrderUC: CreateOrderUseCase,
    private readonly cancelOrderUC: CancelOrderUseCase,
    private readonly trackingUC: TrackingUseCase,
    private readonly calculateFeeUC: CalculateFeeUseCase,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {}

  /**
   * Hàm private chung để xử lý config và enrich payload
   */
  private enrichPayloadWithConfig<T extends { token?: string }>(
    payload: T,
    config: IntegrationConfigEntity | null | undefined,
  ): T {
    const enriched: any = {
      ...payload,
    };

    // Ưu tiên: payload > config > env
    if (config && config.config) {
      const vtpConfig = config.config as any;
      enriched.token = payload.token || vtpConfig.token || this.configService.get<string>("VIETTEL_POST_TOKEN") || "";
    } else {
      enriched.token = payload.token || this.configService.get<string>("VIETTEL_POST_TOKEN") || "";
    }

    return enriched as T;
  }

  async createShipment(
    payload: CreateShipmentPayload,
  ): Promise<ShipmentResult> {
    // Lấy token từ payload hoặc env
    const token = payload.token || this.configService.get<string>("VIETTEL_POST_TOKEN") || "";
    const enrichedPayload = { ...payload, token };
    return this.createOrderUC.execute(enrichedPayload);
  }

  async getTrackingStatus(
    payload: GetTrackingStatusPayload,
  ): Promise<TrackingResult> {
    // Lấy token từ payload hoặc env
    const token = payload.token || this.configService.get<string>("VIETTEL_POST_TOKEN") || "";
    return this.trackingUC.execute({
      orderCode: payload.trackingCode,
      token,
    });
  }

  async cancelShipment(
    payload: CancelShipmentPayload,
  ): Promise<CancelResult> {
    // Lấy token từ payload hoặc env
    const token = payload.token || this.configService.get<string>("VIETTEL_POST_TOKEN") || "";
    return this.cancelOrderUC.execute({
      orderCode: payload.trackingCode,
      token,
    });
  }

  async calculateFee(
    payload: CalculateFeePayload,
  ): Promise<FeeResult> {
    // Note: calculateFeeUC sẽ cần được cập nhật để handle CalculateFeePayload
    // Tạm thời giữ nguyên implementation hiện tại
    return this.calculateFeeUC.execute(payload as any);
  }
}

