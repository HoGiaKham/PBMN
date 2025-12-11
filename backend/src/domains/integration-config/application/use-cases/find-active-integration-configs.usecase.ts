import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class FindActiveIntegrationConfigsUseCase {
  constructor(
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
    private readonly cacheService: CacheService,
  ) {}

  async execute(
    provider: IntegrationProvider,
  ): Promise<IntegrationConfigEntity[]> {
    const cacheKey = `integration_config:active:${provider}`;

    // Try to get from cache first
    const cached =
      await this.cacheService.get<IntegrationConfigEntity[]>(cacheKey);
    if (cached) {
      return cached;
    }

    // If not in cache, fetch from database
    const configs = await this.repository.findActiveByProviderOrdered(provider);

    // Cache indefinitely (or very long TTL) since this data rarely changes
    await this.cacheService.set(cacheKey, configs, {
      ttlSeconds: 86400 * 365, // 1 year
      tags: [`integration_config:${provider}`],
    });

    return configs;
  }
}
