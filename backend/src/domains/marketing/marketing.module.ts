import { Module } from "@nestjs/common";
import { FacebookAdCreativesModule } from "./facebook-ad-creative/facebook-ad-creatives.module";
import { FacebookAdsModule } from "./facebook-ads/facebook-ads.module";
import { FacebookAdsetsModule } from "./facebook-adsets/facebook-adsets.module";
import { FacebookAssetsModule } from "./facebook-assets/facebook-assets.module";
import { FacebookCampaignsModule } from "./facebook-campaigns/facebook-campaigns.module";
import { FacebookInsightsModule } from "./facebook-insights/facebook-insights.module";
import { PageWelcomeMessageModule } from "./facebook-page-welcome-messages/facebook-page-welcome-message.module";

/**
 * MarketingModule
 * - Gom nhóm các tính năng liên quan tới Marketing
 * - Import các module con như FacebookCampaignsModule, AdSetsModule, AdsModule...
 */
@Module({
  imports: [
    FacebookCampaignsModule, // Module quản lý Facebook Chiến dịch
    FacebookAdsetsModule, // Module quản lý Facebook Nhóm quảng cáo
    FacebookAdsModule, // Module quản lý Facebook Quảng cáo
    FacebookAdCreativesModule, // Module quản lý Facebook Creative
    FacebookAssetsModule, // Module quản lý tài nguyên cho marketing
    FacebookInsightsModule,
    PageWelcomeMessageModule,
  ],
  controllers: [],
  providers: [],
  exports: [
    FacebookCampaignsModule,
    FacebookAdsetsModule,
    FacebookAdsModule,
    FacebookAdCreativesModule,
    FacebookAssetsModule,
    FacebookInsightsModule,
    PageWelcomeMessageModule,
  ],
})
export class MarketingModule {}
