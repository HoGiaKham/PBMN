import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "src/common/guards/jwt-auth.guard";
import { CurrentUserId } from "src/common/decorators/current-user-id.decorator";
import { TemplateCampaign } from "../../domain/entities/template-campaign.entity";
import FilterTemplateCampaignDto from "../../application/dto/filter-template-campaign.dto";
import { CreateOrUpdateTemplateCampaignUseCase } from "../../application/use-cases/create-or-update-template-campaign.usecase";
import { FindAllTemplateCampaignsUseCase } from "../../application/use-cases/find-all-template-campaigns.usecase";
import { FindOneTemplateCampaignUseCase } from "../../application/use-cases/find-one-template-campaign.usecase";
import { RemoveTemplateCampaignUseCase } from "../../application/use-cases/remove-template-campaign.usecase";

@UseGuards(JwtAuthGuard)
@Controller("template-campaign")
export class TemplateCampaignController {
  constructor(
    private readonly createOrUpdateTemplateCampaignUseCase: CreateOrUpdateTemplateCampaignUseCase,
    private readonly findAllTemplateCampaignsUseCase: FindAllTemplateCampaignsUseCase,
    private readonly findOneTemplateCampaignUseCase: FindOneTemplateCampaignUseCase,
    private readonly removeTemplateCampaignUseCase: RemoveTemplateCampaignUseCase,
  ) {}

  @Post()
  async createOrUpdate(
    @CurrentUserId() userId: string,
    @Body("name") name: string,
    @Body("config")
    config: {
      campaign: Record<string, any>;
      adset: Record<string, any>;
      ad: Record<string, any>;
    },
    @Body("id") id?: string,
  ): Promise<TemplateCampaign> {
    return this.createOrUpdateTemplateCampaignUseCase.execute(
      userId,
      name,
      config,
      id,
    );
  }

  @Get()
  async findAll(
    @CurrentUserId() userId: string,
    @Query() query: FilterTemplateCampaignDto,
  ) {
    return this.findAllTemplateCampaignsUseCase.execute(userId, query);
  }

  @Get(":id")
  async findOne(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<TemplateCampaign> {
    return this.findOneTemplateCampaignUseCase.execute(id, userId);
  }

  @Delete(":id")
  async remove(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<{ success: boolean }> {
    await this.removeTemplateCampaignUseCase.execute(id, userId);
    return { success: true };
  }
}
