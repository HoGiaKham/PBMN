import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TemplateCampaign } from "./domain/entities/template-campaign.entity";
import { TemplateCampaignController } from "./interface/controllers/template-campaigns.controller";
import { CreateOrUpdateTemplateCampaignUseCase } from "./application/use-cases/create-or-update-template-campaign.usecase";
import { FindAllTemplateCampaignsUseCase } from "./application/use-cases/find-all-template-campaigns.usecase";
import { FindOneTemplateCampaignUseCase } from "./application/use-cases/find-one-template-campaign.usecase";
import { RemoveTemplateCampaignUseCase } from "./application/use-cases/remove-template-campaign.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([TemplateCampaign])],
  controllers: [TemplateCampaignController],
  providers: [
    CreateOrUpdateTemplateCampaignUseCase,
    FindAllTemplateCampaignsUseCase,
    FindOneTemplateCampaignUseCase,
    RemoveTemplateCampaignUseCase,
  ],
  exports: [],
})
export class TemplateCampaignModule {}
