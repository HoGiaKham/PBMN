import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookCampaignsController } from "./facebook-campaigns.controller";
import { FacebookCampaignsService } from "./facebook-campaigns.service";
import { AdCampaign } from "./entities/ad-campaigns.entity";
import { AdCampaignInsightDaily } from "./entities/ad-campaign-insight-daily.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([AdCampaign, AdCampaignInsightDaily]),
    HttpModule,
    FacebookAdAccountsModule,
  ],
  controllers: [FacebookCampaignsController],
  providers: [FacebookCampaignsService],
  exports: [FacebookCampaignsService],
})
export class FacebookCampaignsModule {}
