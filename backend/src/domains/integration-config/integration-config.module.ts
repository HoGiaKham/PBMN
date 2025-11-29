import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { HttpModule } from "@nestjs/axios";
import { IntegrationConfigEntity } from "./domain/entities/integration-config.entity";
import { IntegrationConfigRepository } from "./domain/repositories/integration-config.repository";
import { IntegrationConfigRepositoryToken } from "src/shared/tokens/di.tokens";
import { IntegrationConfigController } from "./interface/controllers/integration-config.controller";
import { CreateIntegrationConfigUseCase } from "./application/use-cases/create-integration-config.usecase";
import { FindIntegrationConfigsUseCase } from "./application/use-cases/find-integration-configs.usecase";
import { FindActiveIntegrationConfigsUseCase } from "./application/use-cases/find-active-integration-configs.usecase";
import { UpdateIntegrationConfigUseCase } from "./application/use-cases/update-integration-config.usecase";
import { DeleteIntegrationConfigUseCase } from "./application/use-cases/delete-integration-config.usecase";
import { FetchProviderConfigUseCase } from "./application/use-cases/fetch-provider-config.usecase";
import { ToggleProviderIntegrationsUseCase } from "./application/use-cases/toggle-provider-integrations.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([IntegrationConfigEntity]),
    HttpModule,
  ],
  controllers: [IntegrationConfigController],
  providers: [
    {
      provide: IntegrationConfigRepositoryToken,
      useClass: IntegrationConfigRepository,
    },
    CreateIntegrationConfigUseCase,
    FindIntegrationConfigsUseCase,
    FindActiveIntegrationConfigsUseCase,
    UpdateIntegrationConfigUseCase,
    DeleteIntegrationConfigUseCase,
    FetchProviderConfigUseCase,
    ToggleProviderIntegrationsUseCase,
  ],
  exports: [
    IntegrationConfigRepositoryToken,
    FindActiveIntegrationConfigsUseCase,
  ],
})
export class IntegrationConfigModule {}

