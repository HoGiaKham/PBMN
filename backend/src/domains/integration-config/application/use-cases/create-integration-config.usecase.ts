import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { CreateIntegrationConfigDto } from "../dto/create-integration-config.dto";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import { CacheService } from "src/infrastructure/cache/cache.service";
import { getIntegrationType } from "src/shared/enums/integration.enums";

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

    const entity = await this.repository.create({
      type,
      provider: dto.provider,
      name: dto.name,
      config: dto.config,
      isActive: dto.isActive ?? true,
      description: dto.description,
      priority: dto.priority ?? 0,
      metadata: dto.metadata,
    });

    // Invalidate cache for this provider
    await this.cacheService.deleteKeysByTag(`integration_config:${dto.provider}`);

    return entity;
  }
}

