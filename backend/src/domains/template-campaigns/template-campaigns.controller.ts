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
import { TemplateCampaignService } from "./template-campaigns.service";
import { TemplateCampaign } from "./entities/template-campaign.entity";
import FilterTemplateCampaignDto from "./dtos/filter-template-campaign.dto";

@UseGuards(JwtAuthGuard)
@Controller("template-campaign")
export class TemplateCampaignController {
  constructor(private readonly service: TemplateCampaignService) {}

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
    return this.service.createOrUpdate(userId, name, config, id);
  }

  @Get()
  async findAll(
    @CurrentUserId() userId: string,
    @Query() query: FilterTemplateCampaignDto,
  ) {
    return this.service.findAll(userId, query);
  }

  @Get(":id")
  async findOne(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<TemplateCampaign> {
    return this.service.findOne(id, userId);
  }

  @Delete(":id")
  async remove(
    @CurrentUserId() userId: string,
    @Param("id") id: string,
  ): Promise<{ success: boolean }> {
    await this.service.remove(id, userId);
    return { success: true };
  }
}
