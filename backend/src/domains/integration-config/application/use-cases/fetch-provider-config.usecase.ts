import { Injectable } from "@nestjs/common";
import {
  IntegrationProvider,
  IntegrationType,
  getIntegrationType,
} from "src/shared/enums/integration.enums";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { FetchProviderConfigDto } from "../dto/fetch-provider-config.dto";
import { ProviderConfigGateway } from "../../domain/types/provider-response.types";

@Injectable()
export class FetchProviderConfigUseCase {
  constructor(private readonly shippingFactory: ShippingProviderFactory) {}

  async execute(dto: FetchProviderConfigDto): Promise<ProviderConfigGateway> {
    const integrationType = getIntegrationType(dto.provider);

    // Handle shipping providers
    if (integrationType === IntegrationType.SHIPPING) {
      return this.fetchShippingProviderConfig(dto);
    }

    // Handle accounting providers
    if (integrationType === IntegrationType.ACCOUNTING) {
      return this.fetchAccountingProviderConfig(dto);
    }

    throw new Error(`Unsupported provider type for: ${dto.provider}`);
  }

  private async fetchShippingProviderConfig(
    dto: FetchProviderConfigDto,
  ): Promise<ProviderConfigGateway> {
    // Map IntegrationProvider to ShippingProvider enum
    const shippingProviderMap: Record<string, ShippingProvider> = {
      [IntegrationProvider.GHN]: ShippingProvider.GHN,
      [IntegrationProvider.GHTK]: ShippingProvider.GHTK,
      [IntegrationProvider.VIETTEL_POST]: ShippingProvider.VIETTEL_POST,
    };

    const shippingProviderEnum = shippingProviderMap[dto.provider];

    // Xử lý INTERNAL provider - không cần cấu hình
    // Nếu không tìm thấy trong map và provider là "internal", trả về message ngay
    if (!shippingProviderEnum && (dto.provider as string) === "internal") {
      return { message: "INTERNAL không cần cấu hình thêm" };
    }

    if (!shippingProviderEnum) {
      throw new Error(`No shipping provider mapping for: ${dto.provider}`);
    }

    // Get provider from factory
    const provider =
      this.shippingFactory.getProviderByEnum(shippingProviderEnum);

    if (!provider) {
      return {
        message: `${dto.provider.toUpperCase()} không cần cấu hình thêm`,
      };
    }

    // Check if provider has getConfig method
    if (!provider.getConfig) {
      return {
        message: `${dto.provider.toUpperCase()} không cần cấu hình thêm`,
      };
    }

    // Call getConfig with temporary configId (token will be used directly)
    const result = await provider.getConfig({
      configId: dto.configId,
      token: dto.token,
    });

    return {
      shops: result.shops,
      serviceTypes: result.serviceTypes,
      message: result.message,
    };
  }

  private async fetchAccountingProviderConfig(
    dto: FetchProviderConfigDto,
  ): Promise<ProviderConfigGateway> {
    // Handle MISA and other accounting providers
    switch (dto.provider) {
      case IntegrationProvider.MISA:
        return { message: "MISA config chưa được triển khai" };
      default:
        throw new Error(`Unsupported accounting provider: ${dto.provider}`);
    }
  }
}
