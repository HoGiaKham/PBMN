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
export class GHNShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.GHN;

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
        this.configService.get<string>("GHN_TOKEN") ||
        "",
      shopId:
        (payload as any).shopId ||
        this.configService.get<string>("GHN_SHOP_ID") ||
        undefined,
    };

    return this.createOrderUC.execute(enrichedPayload);
  }

  async getTrackingStatus(
    trackingCode: string,
    options?: { token?: string; shopId?: string },
  ): Promise<TrackingResult> {
    return this.trackingUC.execute({
      orderCode: trackingCode,
      token: options?.token || this.configService.get<string>("GHN_TOKEN") || "",
      shopId: options?.shopId || this.configService.get<string>("GHN_SHOP_ID") || undefined,
    });
  }

  async cancelShipment(
    trackingCode: string,
    options?: { token?: string; shopId?: string },
  ): Promise<CancelResult> {
    return this.cancelOrderUC.execute({
      orderCode: trackingCode,
      token: options?.token || this.configService.get<string>("GHN_TOKEN") || "",
      shopId: options?.shopId || this.configService.get<string>("GHN_SHOP_ID") || undefined,
    });
  }

  async calculateFee(payload: {
    fromDistrictId: number;
    fromWardCode: string;
    toDistrictId: number;
    toWardCode: string;
    weight: number;
    serviceTypeId?: number;
    serviceId?: number;
    insuranceValue?: number;
    coupon?: string;
    token?: string;
    shopId?: string;
  }): Promise<FeeResult> {
    const enrichedPayload = {
      ...payload,
      token:
        payload.token ||
        this.configService.get<string>("GHN_TOKEN") ||
        "",
      shopId:
        payload.shopId ||
        this.configService.get<string>("GHN_SHOP_ID") ||
        undefined,
    };

    return this.calculateFeeUC.execute(enrichedPayload);
  }
}

