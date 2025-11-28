import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { UpdateIntegrationConfigDto } from "../dto/update-integration-config.dto";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";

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

    await this.repository.update(id, dto);

    // Invalidate cache for this provider
    await this.cacheService.deleteKeysByTag(`integration_config:${existing.provider}`);

    // Return updated entity
    const updated = await this.repository.findById(id);
    if (!updated) {
      throw new Error(`Failed to retrieve updated integration config`);
    }

    return updated;
  }
}

