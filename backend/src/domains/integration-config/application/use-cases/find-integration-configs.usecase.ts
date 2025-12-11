import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import {
  IntegrationProvider,
  IntegrationType,
} from "src/shared/enums/integration.enums";

@Injectable()
export class FindIntegrationConfigsUseCase {
  constructor(
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
  ) {}

  async execute(
    provider?: IntegrationProvider,
    type?: IntegrationType,
  ): Promise<IntegrationConfigEntity[]> {
    if (provider) {
      return this.repository.findByProvider(provider);
    }
    if (type) {
      return this.repository.findByType(type);
    }
    return this.repository.findAll();
  }
}
