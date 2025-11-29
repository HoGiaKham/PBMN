import { Injectable, Inject } from "@nestjs/common";
import {
  CreateShipmentPayload,
  ShipmentResult,
  TrackingResult,
  CancelResult,
  FeeResult,
  ShippingProviderPort,
  CalculateFeePayload,
  GetTrackingStatusPayload,
  CancelShipmentPayload,
} from "src/application/shipping/ports/shipping-provider.port";
import { CreateOrderUseCase } from "./use-cases/create-order.usecase";
import { CancelOrderUseCase } from "./use-cases/cancel-order.usecase";
import { TrackingUseCase } from "./use-cases/tracking.usecase";
import { CalculateFeeUseCase } from "./use-cases/calculate-fee.usecase";
import { CalculateFeeDto } from "./dtos/calculate-fee.dto";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { AddressMapperService } from "src/domains/address/domain/services/address-mapper.service";
import { hasItems } from "src/common/helper/array.helper";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";

@Injectable()
export class GHNShippingProvider implements ShippingProviderPort {
  readonly code = ShippingProvider.GHN;

  constructor(
    private readonly createOrderUC: CreateOrderUseCase,
    private readonly cancelOrderUC: CancelOrderUseCase,
    private readonly trackingUC: TrackingUseCase,
    private readonly calculateFeeUC: CalculateFeeUseCase,
    private readonly addressMapper: AddressMapperService,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly configRepository: IIntegrationConfigRepository,
  ) {}

  /**
   * Lấy config từ payload.configId nếu có
   */
  private async getConfigFromPayload(
    payload: { configId?: string },
  ): Promise<IntegrationConfigEntity | null> {
    if (!payload.configId) {
      return null;
    }
    return this.configRepository.findById(payload.configId);
  }

  /**
   * Lấy token từ config
   * shopId được truyền từ payload
   * Throw error nếu không có config hoặc thiếu token
   */
  private getToken(
    config: IntegrationConfigEntity | null,
  ): string {
    if (!config || !config.config) {
      throw new Error("GHN config is required. Please provide configId in payload.");
    }

    const ghnConfig = config.config as any;
    const token = ghnConfig.token;

    if (!token) {
      throw new Error("GHN token is required in config.");
    }

    return token;
  }

  async createShipment(payload: CreateShipmentPayload): Promise<ShipmentResult> {
    const config = await this.getConfigFromPayload(payload);
    const token = this.getToken(config);
    return this.createOrderUC.execute({
      ...payload,
      token,
      shopId: payload.shopId,
    });
  }

  async getTrackingStatus(payload: GetTrackingStatusPayload): Promise<TrackingResult> {
    const config = await this.getConfigFromPayload(payload);
    const token = this.getToken(config);
    return this.trackingUC.execute({
      orderCode: payload.trackingCode,
      token,
      shopId: payload.shopId,
    });
  }

  async cancelShipment(payload: CancelShipmentPayload): Promise<CancelResult> {
    const config = await this.getConfigFromPayload(payload);
    const token = this.getToken(config);
    return this.cancelOrderUC.execute({
      orderCode: payload.trackingCode,
      token,
      shopId: payload.shopId,
    });
  }

  async calculateFee(
    payload: CalculateFeePayload,
  ): Promise<FeeResult> {
    // Map payload từ DTO chung sang format GHN
    let fromDistrictId: number | undefined;
    let fromWardCode: string | undefined;
    let toDistrictId: number | undefined;
    let toWardCode: string | undefined;

    // Xử lý địa chỉ nguồn (FROM)
    if (payload.fromDistrictId && payload.fromWardId) {
      // Sử dụng internal IDs - cần map sang GHN IDs
      if (!payload.fromProvinceId) {
        throw new Error("fromProvinceId is required when using internal address IDs");
      }
      const mappedFrom = await this.addressMapper.mapToProvider(
        payload.fromProvinceId,
        payload.fromDistrictId,
        payload.fromWardId,
        IntegrationProvider.GHN,
      );
      fromDistrictId = parseInt(mappedFrom.districtId) || undefined;
      fromWardCode = mappedFrom.wardId;
    } else if (payload.fromDistrictIdProvider && payload.fromWardCodeProvider) {
      // Sử dụng GHN IDs trực tiếp
      fromDistrictId = typeof payload.fromDistrictIdProvider === "number"
        ? payload.fromDistrictIdProvider
        : parseInt(String(payload.fromDistrictIdProvider)) || undefined;
      fromWardCode = payload.fromWardCodeProvider;
    }

    // Xử lý địa chỉ đích (TO)
    if (payload.toDistrictId && payload.toWardId) {
      // Sử dụng internal IDs - cần map sang GHN IDs
      if (!payload.toProvinceId) {
        throw new Error("toProvinceId is required when using internal address IDs");
      }
      const mappedTo = await this.addressMapper.mapToProvider(
        payload.toProvinceId,
        payload.toDistrictId,
        payload.toWardId,
        IntegrationProvider.GHN,
      );
      toDistrictId = parseInt(mappedTo.districtId) || undefined;
      toWardCode = mappedTo.wardId;
    } else if (payload.toDistrictIdProvider && payload.toWardCodeProvider) {
      // Sử dụng GHN IDs trực tiếp
      toDistrictId = typeof payload.toDistrictIdProvider === "number"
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

    // Lấy config từ payload.configId nếu có
    const config = await this.getConfigFromPayload(payload);
    const token = this.getToken(config);

    // Tạo payload cho GHN calculate fee
    const ghnPayload: CalculateFeeDto = {
      fromDistrictId,
      fromWardCode,
      toDistrictId,
      toWardCode,
      weight: totalWeight,
      serviceId: payload.serviceId,
      serviceTypeId: payload.serviceTypeId,
      insuranceValue: payload.insuranceValue,
      codFailedAmount: payload.codFailedAmount,
      coupon: payload.coupon,
      height: payload.height || 20,
      length: payload.length || 20,
      width: payload.width || 20,
      items: hasItems(payload.items)
        ? payload.items.map((item) => ({
            name: item.name,
            quantity: item.quantity,
            height: item.height || 20,
            weight: item.weight || 0,
            length: item.length || 20,
            width: item.width || 20,
          }))
        : [],
      token,
      shopId: payload.shopId,
    };

    return this.calculateFeeUC.execute(ghnPayload);
  }
}

