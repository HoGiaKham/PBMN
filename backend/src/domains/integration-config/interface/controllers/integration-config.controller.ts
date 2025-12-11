import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseEnumPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CreateIntegrationConfigDto } from "../../application/dto/create-integration-config.dto";
import { UpdateIntegrationConfigDto } from "../../application/dto/update-integration-config.dto";
import { FetchProviderConfigDto } from "../../application/dto/fetch-provider-config.dto";
import { CreateIntegrationConfigUseCase } from "../../application/use-cases/create-integration-config.usecase";
import { FindIntegrationConfigsUseCase } from "../../application/use-cases/find-integration-configs.usecase";
import { UpdateIntegrationConfigUseCase } from "../../application/use-cases/update-integration-config.usecase";
import { DeleteIntegrationConfigUseCase } from "../../application/use-cases/delete-integration-config.usecase";
import { FetchProviderConfigUseCase } from "../../application/use-cases/fetch-provider-config.usecase";
import { ToggleProviderIntegrationsDto } from "../../application/dto/toggle-provider-integrations.dto";
import { ToggleProviderIntegrationsUseCase } from "../../application/use-cases/toggle-provider-integrations.usecase";
import {
  IntegrationProvider,
  IntegrationType,
} from "src/shared/enums/integration.enums";

@Controller("integration-configs")
@UseGuards(JwtAuthGuard)
export class IntegrationConfigController {
  constructor(
    private readonly createIntegrationConfig: CreateIntegrationConfigUseCase,
    private readonly findIntegrationConfigs: FindIntegrationConfigsUseCase,
    private readonly updateIntegrationConfig: UpdateIntegrationConfigUseCase,
    private readonly deleteIntegrationConfig: DeleteIntegrationConfigUseCase,
    private readonly fetchProviderConfig: FetchProviderConfigUseCase,
    private readonly toggleProviderIntegrations: ToggleProviderIntegrationsUseCase,
  ) {}

  @Post()
  async create(@Body() dto: CreateIntegrationConfigDto) {
    return this.createIntegrationConfig.execute(dto);
  }

  @Get()
  async findAll(
    @Query("provider") provider?: IntegrationProvider,
    @Query("type") type?: IntegrationType,
  ) {
    return this.findIntegrationConfigs.execute(provider, type);
  }

  @Put(":id")
  async update(
    @Param("id") id: string,
    @Body() dto: UpdateIntegrationConfigDto,
  ) {
    return this.updateIntegrationConfig.execute(id, dto);
  }

  @Delete(":id")
  async delete(@Param("id") id: string) {
    await this.deleteIntegrationConfig.execute(id);
    return { success: true };
  }

  @Post("fetch-config")
  async fetchConfig(@Body() dto: FetchProviderConfigDto) {
    return this.fetchProviderConfig.execute(dto);
  }

  @Put("provider/:provider/status")
  async toggleProvider(
    @Param("provider", new ParseEnumPipe(IntegrationProvider))
    provider: IntegrationProvider,
    @Body() dto: ToggleProviderIntegrationsDto,
  ) {
    await this.toggleProviderIntegrations.execute(provider, dto.isActive);
    return { success: true };
  }
}
