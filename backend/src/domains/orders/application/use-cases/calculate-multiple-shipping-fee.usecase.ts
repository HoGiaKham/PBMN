import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { CalculateMultipleShippingFeeDto } from "../dto/calculate-multiple-shipping-fee.dto";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "src/domains/integration-config/domain/repositories/integration-config.repository.interface";
import { IntegrationConfigEntity } from "src/domains/integration-config/domain/entities/integration-config.entity";
import { AddressMapperService } from "src/domains/address/domain/services/address-mapper.service";
import { ShippingProvider } from "src/shared/enums/order.enums";
import {
  IntegrationProvider,
  IntegrationType,
} from "src/shared/enums/integration.enums";
import { CalculateFeePayload } from "src/application/shipping/ports/payloads/calculate-fee.payload";
import { FeeResult } from "src/application/shipping/ports/results/shipment-results.interface";

/**
 * Kết quả tính phí cho một config
 */
export interface ConfigFeeResult {
  configId: string;
  provider: IntegrationProvider;
  configName: string;
  fee: number;
  error?: string;
  raw?: any;
}

/**
 * Kết quả tính phí cho nhiều configs
 */
export interface MultipleFeeResult {
  results: ConfigFeeResult[];
  totalConfigs: number;
  successCount: number;
  failedCount: number;
}

/**
 * Use-case để tính phí vận chuyển tự động từ nhiều configs
 * Sử dụng mapping để lấy địa chỉ đúng cho từng provider
 */
@Injectable()
export class CalculateMultipleShippingFeeUseCase {
  constructor(
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly configRepository: IIntegrationConfigRepository,
    private readonly addressMapperService: AddressMapperService,
  ) {}

  /**
   * Map IntegrationProvider sang ShippingProvider enum
   * INTERNAL không có trong IntegrationProvider, nên không cần xử lý
   */
  private mapToShippingProvider(
    provider: IntegrationProvider,
  ): ShippingProvider | null {
    const providerMap: Partial<Record<IntegrationProvider, ShippingProvider>> =
      {
        [IntegrationProvider.GHN]: ShippingProvider.GHN,
        [IntegrationProvider.GHTK]: ShippingProvider.GHTK,
        [IntegrationProvider.VIETTEL_POST]: ShippingProvider.VIETTEL_POST,
        [IntegrationProvider.SPX]: ShippingProvider.SPX,
      };

    return providerMap[provider] || null;
  }

  async execute(
    dto: CalculateMultipleShippingFeeDto,
  ): Promise<MultipleFeeResult> {
    // 1. Lấy tất cả configs từ database
    const configs = await Promise.all(
      dto.configIds.map((id) => this.configRepository.findById(id)),
    );

    // 2. Kiểm tra configs có tồn tại và active không
    const validConfigs = configs.filter(
      (config): config is IntegrationConfigEntity => {
        if (!config) {
          return false;
        }
        if (!config.isActive) {
          return false;
        }
        // Chỉ lấy shipping configs
        if (config.type !== IntegrationType.SHIPPING) {
          return false;
        }
        return true;
      },
    );

    if (validConfigs.length === 0) {
      throw new NotFoundException(
        "No active shipping configs found for the provided IDs",
      );
    }

    // 3. Tính phí cho từng config
    const results: ConfigFeeResult[] = await Promise.all(
      validConfigs.map(async (config) => {
        try {
          // Map IntegrationProvider sang ShippingProvider
          const shippingProvider = this.mapToShippingProvider(config.provider);

          // Skip nếu không map được (ví dụ: MISA) hoặc là INTERNAL
          if (
            !shippingProvider ||
            shippingProvider === ShippingProvider.INTERNAL
          ) {
            return {
              configId: config.id,
              provider: config.provider,
              configName: config.name,
              fee: 0,
              error:
                shippingProvider === ShippingProvider.INTERNAL
                  ? "INTERNAL provider does not support calculate fee API"
                  : `Provider ${config.provider} is not a shipping provider`,
            };
          }

          // Map địa chỉ từ internal IDs sang provider IDs
          const mappedAddress = await this.addressMapperService.mapToProvider(
            dto.provinceId,
            dto.districtId,
            dto.wardId,
            config.provider,
          );

          // Lấy shipping provider instance
          const providerInstance =
            this.shippingFactory.getProviderByEnum(shippingProvider);

          if (!providerInstance) {
            throw new BadRequestException(
              `Shipping provider ${shippingProvider} is not available`,
            );
          }

          if (!providerInstance.calculateFee) {
            throw new BadRequestException(
              `Provider ${config.provider} does not support calculate fee`,
            );
          }

          // Tạo payload cho calculateFee
          const payload: CalculateFeePayload = {
            // Địa chỉ đích (TO) - sử dụng mapped address
            toProvinceId: mappedAddress.provinceId,
            toDistrictId: mappedAddress.districtId,
            toWardId: mappedAddress.wardId,

            // Thông tin đơn hàng
            weight: dto.weight,
            length: dto.length,
            width: dto.width,
            height: dto.height,
            items: dto.items,

            // Thông tin dịch vụ
            serviceId: dto.serviceId,
            serviceTypeId: dto.serviceTypeId,
            insuranceValue: dto.insuranceValue,
            codFailedAmount: dto.codFailedAmount,
            coupon: dto.coupon,

            // Config ID để adapter tự động lấy config
            configId: config.id,
          };

          // Tính phí
          const feeResult: FeeResult =
            await providerInstance.calculateFee(payload);

          return {
            configId: config.id,
            provider: config.provider,
            configName: config.name,
            fee: feeResult.fee,
            raw: feeResult.raw,
          };
        } catch (error: any) {
          return {
            configId: config.id,
            provider: config.provider,
            configName: config.name,
            fee: 0,
            error: error.message || "Failed to calculate fee",
          };
        }
      }),
    );

    // 4. Tính toán thống kê
    const successCount = results.filter((r) => !r.error).length;
    const failedCount = results.filter((r) => r.error).length;

    return {
      results,
      totalConfigs: results.length,
      successCount,
      failedCount,
    };
  }
}
