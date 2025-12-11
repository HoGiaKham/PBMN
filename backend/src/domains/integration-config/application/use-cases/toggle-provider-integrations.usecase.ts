import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { IntegrationProvider } from "src/shared/enums/integration.enums";
import { CacheService } from "src/infrastructure/cache/cache.service";

@Injectable()
export class ToggleProviderIntegrationsUseCase {
  constructor(
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
    private readonly cacheService: CacheService,
  ) {}

  async execute(
    provider: IntegrationProvider,
    isActive: boolean,
  ): Promise<void> {
    await this.repository.updateByProvider(provider, { isActive });
    await this.cacheService.deleteKeysByTag(`integration_config:${provider}`);
  }
}
