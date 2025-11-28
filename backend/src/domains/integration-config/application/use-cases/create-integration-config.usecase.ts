import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { CreateIntegrationConfigDto } from "../dto/create-integration-config.dto";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { getIntegrationType, IntegrationProvider } from "src/shared/enums/integration.enums";
import { IntegrationConfigData, GHNConfig, GHTKConfig, ViettelPostConfig, MISAConfig } from "../../domain/types/integration-config.types";

@Injectable()
export class CreateIntegrationConfigUseCase {
  constructor(
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
    private readonly cacheService: CacheService,
  ) {}

  async execute(dto: CreateIntegrationConfigDto): Promise<IntegrationConfigEntity> {
    // Auto-detect type từ provider nếu không được cung cấp
    const type = dto.type || getIntegrationType(dto.provider);

    // Validate và cast config theo provider type
    const config = this.validateAndCastConfig(dto.provider, dto.config);

    const entity = await this.repository.create({
      type,
      provider: dto.provider,
      name: dto.name,
      config,
      isActive: dto.isActive ?? true,
      priority: dto.priority ?? 0,
    });

    // Invalidate cache for this provider
    await this.cacheService.deleteKeysByTag(`integration_config:${dto.provider}`);

    return entity;
  }

  /**
   * Validate và cast config object theo provider type
   */
  private validateAndCastConfig(
    provider: IntegrationProvider,
    config: Record<string, any>,
  ): IntegrationConfigData {
    // Ensure token exists
    if (!config.token || typeof config.token !== "string") {
      throw new Error("Token is required in config");
    }

    switch (provider) {
      case IntegrationProvider.GHN: {
        const ghnConfig: GHNConfig = {
          token: config.token,
          shopIds: Array.isArray(config.shopIds) ? config.shopIds : [],
          webhookSecret: config.webhookSecret,
        };
        return ghnConfig;
      }
      case IntegrationProvider.GHTK: {
        const ghtkConfig: GHTKConfig = {
          token: config.token,
          partnerCode: config.partnerCode,
          webhookSecret: config.webhookSecret,
        };
        return ghtkConfig;
      }
      case IntegrationProvider.VIETTEL_POST: {
        const vtpConfig: ViettelPostConfig = {
          token: config.token,
          webhookSecret: config.webhookSecret,
        };
        return vtpConfig;
      }
      case IntegrationProvider.MISA: {
        const misaConfig: MISAConfig = {
          token: config.token,
          webhookSecret: config.webhookSecret,
        };
        return misaConfig;
      }
      default:
        throw new Error(`Unsupported provider: ${provider}`);
    }
  }
}

