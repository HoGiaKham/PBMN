import { Injectable, Inject, BadRequestException } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { CalculateShippingFeeDto } from "../dto/calculate-shipping-fee.dto";
import {
  FeeResult,
  CalculateFeePayload,
} from "src/application/shipping/ports/shipping-provider.port";
import { ShippingProvider } from "src/shared/enums/order.enums";

/**
 * Use-case để tính phí vận chuyển
 * Chỉ gửi DTO trực tiếp vào provider, provider tự xử lý mapping
 * Config sẽ được adapter tự động tìm từ configId trong payload
 */
@Injectable()
export class CalculateShippingFeeUseCase {
  constructor(
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
  ) {}

  async execute(dto: CalculateShippingFeeDto): Promise<FeeResult> {
    // INTERNAL provider không hỗ trợ tính phí từ API
    if (dto.provider === ShippingProvider.INTERNAL) {
      return { fee: 0 };
    }

    // Lấy shipping provider
    const shippingProvider = this.shippingFactory.getProviderByEnum(
      dto.provider,
    );
    if (!shippingProvider) {
      throw new BadRequestException(
        `Shipping provider ${dto.provider} is not available`,
      );
    }

    if (!shippingProvider.calculateFee) {
      throw new BadRequestException(
        `Provider ${dto.provider} does not support calculate fee`,
      );
    }

    // Map DTO sang CalculateFeePayload
    const payload: CalculateFeePayload = {
      // providerAddressId từ address-mapping
      fromProvinceId: dto.fromProvinceId,
      fromDistrictId: dto.fromDistrictId,
      fromWardId: dto.fromWardId,
      toProvinceId: dto.toProvinceId,
      toDistrictId: dto.toDistrictId,
      toWardId: dto.toWardId,

      // Provider-specific IDs (GHN)
      fromDistrictIdProvider: dto.fromDistrictIdGHN,
      fromWardCodeProvider: dto.fromWardCode,
      toDistrictIdProvider: dto.toDistrictIdGHN,
      toWardCodeProvider: dto.toWardCode,

      // Order information
      weight: dto.weight,
      length: dto.length,
      width: dto.width,
      height: dto.height,
      items: dto.items,

      // Service information
      serviceId: dto.serviceId,
      serviceTypeId: dto.serviceTypeId,
      insuranceValue: dto.insuranceValue,
      codFailedAmount: dto.codFailedAmount,
      coupon: dto.coupon,

      // Config ID - adapter sẽ tự động tìm config từ đây
      configId: dto.configId,
    };

    // Gửi payload vào calculateFee, adapter sẽ tự động tìm config từ payload.configId
    return shippingProvider.calculateFee(payload);
  }
}
