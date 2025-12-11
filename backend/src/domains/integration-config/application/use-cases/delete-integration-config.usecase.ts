import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class DeleteIntegrationConfigUseCase {
  constructor(
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
    private readonly cacheService: CacheService,
  ) {}

  async execute(id: string): Promise<void> {
    // Get existing entity to know the provider
    const existing = await this.repository.findById(id);
    if (!existing) {
      throw new Error(`Integration config with id ${id} not found`);
    }

    await this.repository.delete(id);

    // Invalidate cache for this provider
    await this.cacheService.deleteKeysByTag(
      `integration_config:${existing.provider}`,
    );
  }
}
