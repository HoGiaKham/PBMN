import { Inject, Injectable } from "@nestjs/common";
import { AccountingProviderFactory } from "src/application/accouting/factories/accounting-provider.factory";
import { ShippingProviderFactory } from "src/application/shipping";
import { CacheService } from "src/infrastructure/cache/cache.service";
import {
  AccountingProvider,
  getIntegrationType,
  IntegrationProvider,
} from "src/shared/enums/integration.enums";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import {
  GHNConfig,
  GHTKConfig,
  IntegrationConfigData,
  SPXConfig,
  ViettelPostConfig
} from "../../domain/types/integration-config.types";
import { CreateIntegrationConfigDto } from "../dto/create-integration-config.dto";

@Injectable()
export class CreateIntegrationConfigUseCase {
  constructor(
    @Inject(AccountingProviderFactory)
    private readonly accountingFactory: AccountingProviderFactory,
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
    private readonly cacheService: CacheService,
  ) { }

  async execute(
    dto: CreateIntegrationConfigDto,
  ): Promise<IntegrationConfigEntity> {
    // Auto-detect type từ provider nếu không được cung cấp
    const type = dto.type || getIntegrationType(dto.provider);

    // Validate và cast config theo provider type
    const config = await this.validateAndCastConfig(dto.provider, dto.config);

    const entity = await this.repository.create({
      type,
      provider: dto.provider,
      name: dto.name,
      config,
      isActive: dto.isActive ?? true,
      priority: dto.priority ?? 0,
    });

    // Invalidate cache for this provider
    await this.cacheService.deleteKeysByTag(
      `integration_config:${dto.provider}`,
    );

    return entity;
  }

  /**
   * Validate và cast config object theo provider type
   */
  private async validateAndCastConfig(
    provider: IntegrationProvider,
    config: Record<string, any>,
  ): Promise<IntegrationConfigData> {
    switch (provider) {
      case IntegrationProvider.GHN: {
        if (!config.token || typeof config.token !== "string") {
          throw new Error("Token is required in config");
        }

        const ghnConfig: GHNConfig = {
          token: config.token,
        };
        return ghnConfig;
      }
      case IntegrationProvider.GHTK: {
        if (!config.token || typeof config.token !== "string") {
          throw new Error("Token is required in config");
        }

        if (!config.partnerCode || typeof config.partnerCode !== "string") {
          throw new Error("Partner code is required in config");
        }

        const ghtkConfig: GHTKConfig = {
          token: config.token,
          partnerCode: config.partnerCode,
        };
        return ghtkConfig;
      }
      case IntegrationProvider.VIETTEL_POST: {
        if (!config.username || typeof config.username !== "string") {
          throw new Error("Username is required in config");
        }

        if (!config.password || typeof config.password !== "string") {
          throw new Error("Password is required in config");
        }

        const shippingProvider = this.shippingFactory.getProviderByEnum(
          ShippingProvider.VIETTEL_POST,
        );

        if (!shippingProvider || !shippingProvider.validateShipment) {
          throw new Error(`Shipping provider ${ShippingProvider.VIETTEL_POST} is not available`);
        }

        const validateShipmentResult = await shippingProvider.validateShipment({
          username: config.username,
          password: config.password,
        });

        if (!validateShipmentResult.token || typeof validateShipmentResult.token !== "string") {
          throw new Error("Token is required in config");
        }

        const vtpConfig: ViettelPostConfig = {
          token: validateShipmentResult.token as any,
        };

        return vtpConfig;
      }
      case IntegrationProvider.SPX: {
        if (!config.token || typeof config.token !== "string") {
          throw new Error("Token is required in config");
        }

        const spxConfig: SPXConfig = {
          token: config.token,
        };
        return spxConfig;
      }
      case IntegrationProvider.MISA: {
        if (!config.username || typeof config.username !== "string") {
          throw new Error("Token is required in config");
        }

        const accoutingProvider = this.accountingFactory.getProviderByEnum(AccountingProvider.MISA);

        const validateResult = await accoutingProvider.validate({
          username: config.username,
          password: config.password,
          taxCode: config.taxCode,
        });

        if (!validateResult.success) {
          throw new Error(`Failed to validate account Misa: ${config.username}`);
        }

        return { ...validateResult, password: config.password, userName: config.username };
      }
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }
  }
}
