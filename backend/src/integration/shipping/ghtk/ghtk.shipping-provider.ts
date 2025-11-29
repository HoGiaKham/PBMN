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
import { CalculateFeeDto } from "./dtos/calculate-fee.dto";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { AddressMapperService } from "src/domains/address/domain/services/address-mapper.service";

@Injectable()
export class GHTKShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.GHTK;

  constructor(
    private readonly createOrderUC: CreateOrderUseCase,
    private readonly cancelOrderUC: CancelOrderUseCase,
    private readonly trackingUC: TrackingUseCase,
    private readonly calculateFeeUC: CalculateFeeUseCase,
    private readonly addressMapper: AddressMapperService,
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
    payload: GetTrackingStatusPayload,
  ): Promise<TrackingResult> {
    return this.trackingUC.execute({
      orderCode: payload.trackingCode,
      token: payload.token || this.configService.get<string>("GHTK_TOKEN") || "",
      clientSource: this.configService.get<string>("GHTK_CLIENT_SOURCE") || "",
    });
  }

  async cancelShipment(
    payload: CancelShipmentPayload,
  ): Promise<CancelResult> {
    return this.cancelOrderUC.execute({
      orderCode: payload.trackingCode,
      token: payload.token || this.configService.get<string>("GHTK_TOKEN") || "",
      clientSource: this.configService.get<string>("GHTK_CLIENT_SOURCE") || "",
    });
  }

  async calculateFee(payload: CalculateFeePayload): Promise<FeeResult> {
    // Validate required address information
    if (!payload.fromProvinceId || !payload.fromDistrictId || !payload.fromWardId) {
      throw new Error("fromProvinceId, fromDistrictId, and fromWardId are required for GHTK calculate fee");
    }
    if (!payload.toProvinceId || !payload.toDistrictId || !payload.toWardId) {
      throw new Error("toProvinceId, toDistrictId, and toWardId are required for GHTK calculate fee");
    }

    // Get address names from internal IDs
    const fromAddress = await this.addressMapper.getFullAddressInfo(
      payload.fromProvinceId,
      payload.fromDistrictId,
      payload.fromWardId,
    );
    const toAddress = await this.addressMapper.getFullAddressInfo(
      payload.toProvinceId,
      payload.toDistrictId,
      payload.toWardId,
    );

    // Calculate total weight from items if available
    let totalWeight = payload.weight || 0;
    if (payload.items && payload.items.length > 0) {
      totalWeight = payload.items.reduce(
        (sum, item) => sum + (item.weight || 0) * item.quantity,
        0,
      );
    }

    // Map to GHTK CalculateFeeDto
    const ghtkPayload: CalculateFeeDto = {
      pickProvince: fromAddress.province.name,
      pickDistrict: fromAddress.district.name,
      pickWard: fromAddress.ward.name,
      province: toAddress.province.name,
      district: toAddress.district.name,
      ward: toAddress.ward.name,
      weight: totalWeight,
      value: payload.insuranceValue || 0,
      transport: "fly", // Default transport
      token: payload.token || this.configService.get<string>("GHTK_TOKEN") || "",
      clientSource: payload.clientSource || this.configService.get<string>("GHTK_CLIENT_SOURCE") || "",
    };

    return this.calculateFeeUC.execute(ghtkPayload);
  }
}
