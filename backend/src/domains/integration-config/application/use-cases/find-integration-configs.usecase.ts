import { Injectable, Inject } from "@nestjs/common";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IIntegrationConfigRepository } from "../../domain/repositories/integration-config.repository.interface";
import { IntegrationConfigEntity } from "../../domain/entities/integration-config.entity";
import {
  IntegrationProvider,
  IntegrationType,
} from "src/shared/enums/integration.enums";
import { plainToInstance } from "class-transformer";
import { IntegrationConfigResponseDto } from "../dto/integration-config-response.dto";

@Injectable()
export class FindIntegrationConfigsUseCase {
  constructor(
    @Inject(IntegrationConfigRepositoryToken)
    private readonly repository: IIntegrationConfigRepository,
  ) {}

  async execute(
    provider?: IntegrationProvider,
    type?: IntegrationType,
  ): Promise<IntegrationConfigResponseDto[]> {
    let entities: IntegrationConfigEntity[];
    
    if (provider) {
      entities = await this.repository.findByProvider(provider);
    } else if (type) {
      entities = await this.repository.findByType(type);
    } else {
      entities = await this.repository.findAll();
    }

    // Transform entities to DTOs, removing token from config
    return entities.map((entity) => {
      const dto = plainToInstance(IntegrationConfigResponseDto, entity, {
        excludeExtraneousValues: true,
        enableImplicitConversion: true,
      });
      
      // Remove token from config if it exists
      if (entity.config && typeof entity.config === 'object' && 'token' in entity.config) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { token, ...configWithoutToken } = entity.config as any;
        dto.config = configWithoutToken;
      } else {
        dto.config = entity.config as any;
      }
      
      return dto;
    });
  }
}
