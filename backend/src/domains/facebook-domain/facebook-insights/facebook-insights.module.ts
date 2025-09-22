// src/insights/insights.module.ts
import { Module } from "@nestjs/common";
import { FacebookInsightsController } from "./facebook-insights.controller";
import { FacebookInsightsService } from "./facebook-insights.service";
import { HttpModule } from "@nestjs/axios";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule],
  controllers: [FacebookInsightsController],
  providers: [FacebookInsightsService],
  exports: [FacebookInsightsService],
})
export class FacebookInsightsModule {}
