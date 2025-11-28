import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { UpdateIntegrationConfigDto } from "../dto/update-integration-config.dto";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { IntegrationConfigData, GHNConfig, GHTKConfig, ViettelPostConfig, MISAConfig } from "../../domain/types/integration-config.types";

@Injectable()
export class UpdateIntegrationConfigUseCase {
  constructor(
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
    private readonly cacheService: CacheService,
  ) {}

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
      updateData.config = this.validateAndCastConfig(
        existing.provider,
        { ...existing.config, ...dto.config },
      );
    }

    await this.repository.update(id, updateData);

    // Invalidate cache for this provider
    await this.cacheService.deleteKeysByTag(`integration_config:${existing.provider}`);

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

