import { Module } from '@nestjs/common';
import { FacebookCampaignsModule } from './facebook-campaigns/facebook-campaigns.module';
import { FacebookAdsetsModule } from './facebook-adsets/facebook-adsets.module';
import { FacebookAdsModule } from './facebook-ads/facebook-ads.module';

/**
 * MarketingModule
 * - Gom nhóm các tính năng liên quan tới Marketing
 * - Import các module con như FacebookCampaignsModule, AdSetsModule, AdsModule...
 */
@Module({
	imports: [
		FacebookCampaignsModule, // Module quản lý Facebook Chiến dịch
		FacebookAdsetsModule, // Module quản lý Facebook Nhóm quảng cáo
		FacebookAdsModule, // Module quản lý Faceboo Quảng cáo
	],
	controllers: [],
	providers: [],
	exports: [
		FacebookCampaignsModule,
		FacebookAdsetsModule,
		FacebookAdsModule,
	],
})
export class MarketingModule { }
