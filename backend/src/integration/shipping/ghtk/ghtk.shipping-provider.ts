import { Injectable, Inject } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  CreateShipmentPayload,
  ShipmentResult,
  TrackingResult,
  CancelResult,
  FeeResult,
  ShippingProviderPort,
} from "src/application/shipping/ports/shipping-provider.port";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { ShippingProvider } from "src/shared/enums/order.enums";

@Injectable()
export class GHTKShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.GHTK;

  constructor(
    private readonly createOrderUC: CreateOrderUseCase,
    private readonly cancelOrderUC: CancelOrderUseCase,
    private readonly trackingUC: TrackingUseCase,
    private readonly calculateFeeUC: CalculateFeeUseCase,
    @Inject(ConfigService)
    private readonly configService: ConfigService,
  ) {}

  async createShipment(
    payload: CreateShipmentPayload,
  ): Promise<ShipmentResult> {
    const enrichedPayload = {
      ...payload,
      token:
        payload.token ||
        this.configService.get<string>("GHTK_TOKEN") ||
        "",
      clientSource:
        payload.clientSource ||
        this.configService.get<string>("GHTK_CLIENT_SOURCE") ||
        "",
    };

    return this.createOrderUC.execute(enrichedPayload);
  }

  async getTrackingStatus(
    trackingCode: string,
    options?: { token?: string; clientSource?: string },
  ): Promise<TrackingResult> {
    return this.trackingUC.execute({
      orderCode: trackingCode,
      token: options?.token || this.configService.get<string>("GHTK_TOKEN") || "",
      clientSource:
        options?.clientSource ||
        this.configService.get<string>("GHTK_CLIENT_SOURCE") ||
        "",
    });
  }

  async cancelShipment(
    trackingCode: string,
    options?: { token?: string; clientSource?: string },
  ): Promise<CancelResult> {
    return this.cancelOrderUC.execute({
      orderCode: trackingCode,
      token: options?.token || this.configService.get<string>("GHTK_TOKEN") || "",
      clientSource:
        options?.clientSource ||
        this.configService.get<string>("GHTK_CLIENT_SOURCE") ||
        "",
    });
  }

  async calculateFee(payload: {
    pickProvince: string;
    pickDistrict: string;
    pickWard: string;
    province: string;
    district: string;
    ward: string;
    weight: number;
    value?: number;
    transport?: string;
    token?: string;
    clientSource?: string;
  }): Promise<FeeResult> {
    const enrichedPayload = {
      ...payload,
      token:
        payload.token ||
        this.configService.get<string>("GHTK_TOKEN") ||
        "",
      clientSource:
        payload.clientSource ||
        this.configService.get<string>("GHTK_CLIENT_SOURCE") ||
        "",
    };

    return this.calculateFeeUC.execute(enrichedPayload);
  }
}
