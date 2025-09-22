import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { TemplateCampaign } from "./entities/template-campaign.entity";
import { TemplateCampaignService } from "./template-campaigns.service";
import { TemplateCampaignController } from "./template-campaigns.controller";

@Module({
  imports: [TypeOrmModule.forFeature([TemplateCampaign])],
  controllers: [TemplateCampaignController],
  providers: [TemplateCampaignService],
  exports: [TemplateCampaignService],
})
export class TemplateCampaignModule {}
