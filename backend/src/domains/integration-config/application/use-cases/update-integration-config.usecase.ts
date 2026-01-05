import { Inject, Injectable } from "@nestjs/common";
import { ShippingProviderFactory } from "src/application/shipping";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { ShippingProvider } from "src/shared/enums/order.enums";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import {
  GHNConfig,
  GHTKConfig,
  IntegrationConfigData,
  MISAConfig,
  SPXConfig,
  ViettelPostConfig,
} from "../../domain/types/integration-config.types";
import { UpdateIntegrationConfigDto } from "../dto/update-integration-config.dto";

@Injectable()
export class UpdateIntegrationConfigUseCase {
  constructor(
    @Inject(ShippingProviderFactory)
    private readonly shippingFactory: ShippingProviderFactory,
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
    private readonly cacheService: CacheService,
  ) { }

  async execute(
    id: string,
    dto: UpdateIntegrationConfigDto,
  ): Promise<IntegrationConfigEntity> {
    // Get existing entity to know the provider
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error(`Integration config with id ${id} not found`);
    }

    // Build update data, handling config separately to ensure type safety
    const updateData: Partial<IntegrationConfigEntity> = {};

    if (dto.name !== undefined) {
      updateData.name = dto.name;
    }
    if (dto.isActive !== undefined) {
      updateData.isActive = dto.isActive;
    }
    if (dto.priority !== undefined) {
      updateData.priority = dto.priority;
    }
    if (dto.config) {
      updateData.config = await this.validateAndCastConfig(existing.provider, {
        ...existing.config,
        ...dto.config,
        token: dto.config.token || existing.config.token,
      });
    }

    await this.repository.update(id, updateData);

    // Invalidate cache for this provider
    await this.cacheService.deleteKeysByTag(
      `integration_config:${existing.provider}`,
    );

    // Return updated entity
    const updated = await this.repository.findById(id);
    if (!updated) {
      throw new Error(`Failed to retrieve updated integration config`);
    }

    return updated;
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
        const ghnConfig: GHNConfig = {
          token: config.token,
        };
        return ghnConfig;
      }
      case IntegrationProvider.GHTK: {
        const ghtkConfig: GHTKConfig = {
          token: config.token,
          partnerCode: config.partnerCode,
        };
        return ghtkConfig;
      }
      case IntegrationProvider.VIETTEL_POST: {
        if (!config.username || typeof config.username !== "string") {
          return {
            token: config.token,
          };
        }

        if (!config.password || typeof config.password !== "string") {
          return {
            token: config.token,
          };
        }

        const shippingProvider = this.shippingFactory.getProviderByEnum(
          ShippingProvider.VIETTEL_POST,
        );
        console.log(!shippingProvider, 'shippingProvider')
        console.log(!shippingProvider?.validateShipment, 'shippingProvider.validateShipment')
        console.log(!shippingProvider?.updateShipment, 'shippingProvider.createShipment')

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
        const spxConfig: SPXConfig = {
          token: config.token,
        };
        return spxConfig;
      }
      case IntegrationProvider.MISA: {
        const misaConfig: MISAConfig = {
          token: config.token,
        };
        return misaConfig;
      }
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }
  }
}
