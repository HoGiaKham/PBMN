import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from "@nestjs/common";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { GetActiveConfigQueryDto } from "../../application/dto/get-active-config.dto";
import { GetMetadataQueryDto } from "../../application/dto/get-metadata-query.dto";
import { SetActiveConfigDto } from "../../application/dto/set-active-config.dto";
import { UpsertTableConfigDto } from "../../application/dto/upsert-table-config.dto";
import { TableConfigSource } from "../../application/enums";
import { GetMetadataUseCase } from "../../application/use-cases/get-metadata.usecase";
import { GetAllConfigsUseCase } from "../../application/use-cases/get-all-configs.usecase";
import { CreateConfigUseCase } from "../../application/use-cases/create-config.usecase";
import { UpdateConfigUseCase } from "../../application/use-cases/update-config.usecase";
import { DeleteConfigUseCase } from "../../application/use-cases/delete-config.usecase";
import { GetAllowedConfigsUseCase } from "../../application/use-cases/get-allowed-configs.usecase";
import { GetActiveConfigUseCase } from "../../application/use-cases/get-active-config.usecase";
import { SetActiveConfigUseCase } from "../../application/use-cases/set-active-config.usecase";

@UseGuards(JwtAuthGuard)
@Controller("table-config")
export class TableConfigController {
  constructor(
    private readonly getMetadataUseCase: GetMetadataUseCase,
    private readonly getAllConfigsUseCase: GetAllConfigsUseCase,
    private readonly createConfigUseCase: CreateConfigUseCase,
    private readonly updateConfigUseCase: UpdateConfigUseCase,
    private readonly deleteConfigUseCase: DeleteConfigUseCase,
    private readonly getAllowedConfigsUseCase: GetAllowedConfigsUseCase,
    private readonly getActiveConfigUseCase: GetActiveConfigUseCase,
    private readonly setActiveConfigUseCase: SetActiveConfigUseCase,
  ) {}

  @Get("metadata")
  getMetadata(
    @CurrentUserId("userId") userId: string,
    @Query() query: GetMetadataQueryDto,
  ) {
    return this.getMetadataUseCase.execute(query);
  }

  @Get("configs")
  getAllConfigs(
    @CurrentUserId("userId") userId: string,
    @Query("source") source: TableConfigSource,
  ) {
    return this.getAllConfigsUseCase.execute(userId, source);
  }

  @Post("configs")
  createConfig(
    @CurrentUserId("userId") userId: string,
    @Body() dto: UpsertTableConfigDto,
  ) {
    return this.createConfigUseCase.execute(userId, dto);
  }

  @Put("configs/:id")
  updateConfig(
    @CurrentUserId("userId") userId: string,
    @Param("id") id: string,
    @Body() dto: UpsertTableConfigDto,
  ) {
    return this.updateConfigUseCase.execute(userId, id, dto);
  }

  @Delete("configs/:id")
  deleteConfig(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<HttpResult> {
    return this.deleteConfigUseCase.execute(userId, id);
  }

  @Get("configs/allowed")
  getAllowedConfigs(
    @CurrentUserId("userId") userId: string,
    @Query("source") source: string,
  ) {
    return this.getAllowedConfigsUseCase.execute(userId, source);
  }

  @Get("active")
  getActive(
    @CurrentUserId("userId") userId: string,
    @Query() q: GetActiveConfigQueryDto,
  ) {
    return this.getActiveConfigUseCase.execute(userId, q);
  }

  @Put("active")
  setActive(@CurrentUserId() userId: string, @Body() dto: SetActiveConfigDto) {
    return this.setActiveConfigUseCase.execute(userId, dto);
  }
}
