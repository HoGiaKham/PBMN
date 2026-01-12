import { Injectable, Inject, NotFoundException } from "@nestjs/common";
import {
  AccountingProvider,
  IntegrationProvider,
  IntegrationType,
  getIntegrationType,
} from "src/shared/enums/integration.enums";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { AccountingProviderFactory } from "src/application/accouting/factories/accounting-provider.factory";
import { ShippingProviderFactory } from "src/application/shipping/factories/shipping-provider.factory";
import { FetchProviderConfigDto } from "../dto/fetch-provider-config.dto";
import { ProviderConfigGateway } from "../../domain/types/provider-response.types";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { AccountingConfigData, ShippingConfigData } from "../../domain/types/integration-config.types";

@Injectable()
export class FetchProviderConfigUseCase {
  constructor(
    private readonly shippingFactory: ShippingProviderFactory,
    private readonly accountingFactory: AccountingProviderFactory,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly integrationConfigRepository: IIntegrationConfigRepository,
  ) { }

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
    // Get config from database to retrieve token
    const integration = await this.integrationConfigRepository.findById(dto.configId);
    if (!integration) {
      throw new NotFoundException(
        `Integration config with id ${dto.configId} not found`,
      );
    }

    // Validate provider matches
    if (integration.provider !== dto.provider) {
      throw new Error(
        `Config provider ${integration.provider} does not match requested provider ${dto.provider}`,
      );
    }

    const config = (integration.config as ShippingConfigData)
    // Extract token from config
    const token = config?.token;
    if (!token || typeof token !== "string") {
      throw new Error(`Token not found in config for id ${dto.configId}`);
    }

    // Map IntegrationProvider to ShippingProvider enum
    const shippingProviderMap: Record<string, ShippingProvider> = {
      [IntegrationProvider.GHN]: ShippingProvider.GHN,
      [IntegrationProvider.GHTK]: ShippingProvider.GHTK,
      [IntegrationProvider.VIETTEL_POST]: ShippingProvider.VIETTEL_POST,
      [IntegrationProvider.SPX]: ShippingProvider.SPX,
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

    // Call getConfig with token from database
    const result = await provider.getConfig({
      configId: dto.configId,
      token: token,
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
    // Get config from database to retrieve authentication info
    const integration = await this.integrationConfigRepository.findById(dto.configId);
    if (!integration) {
      throw new NotFoundException(
        `Integration config with id ${dto.configId} not found`,
      );
    }

    // Validate provider matches
    if (integration.provider !== dto.provider) {
      throw new Error(
        `Config provider ${integration.provider} does not match requested provider ${dto.provider}`,
      );
    }

    const config = integration.config as AccountingConfigData;

    // Map IntegrationProvider to AccountingProvider enum
    const accountingProviderMap: Partial<Record<IntegrationProvider, AccountingProvider>> = {
      [IntegrationProvider.MISA]: AccountingProvider.MISA,
    };

    const accountingProviderEnum = accountingProviderMap[dto.provider];

    if (!accountingProviderEnum) {
      throw new Error(`No accounting provider mapping for: ${dto.provider}`);
    }

    // Get provider from factory
    const provider = this.accountingFactory.getProviderByEnum(accountingProviderEnum);

    if (!provider) {
      return {
        message: `${dto.provider.toUpperCase()} provider not found`,
      };
    }

    // Check if provider has getTemplateConfig method
    if (!provider.getTemplateConfig) {
      return {
        message: `${dto.provider.toUpperCase()} does not support template config fetching`,
      };
    }

    // Call getTemplateConfig with config from database
    const result = await provider.getTemplateConfig({
      configId: dto.configId,
      config: config,
    });

    return {
      templates: result.templates,
      message: result.message,
    };
  }
}
