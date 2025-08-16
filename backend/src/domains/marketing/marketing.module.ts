import { Module } from '@nestjs/common';
import { FacebookCampaignsModule } from './facebook-campaigns/facebook-campaigns.module';
import { FacebookAdsetsModule } from './facebook-adsets/facebook-adsets.module';

/**
 * MarketingModule
 * - Gom nhóm các tính năng liên quan tới Marketing
 * - Import các module con như FacebookCampaignsModule, AdSetsModule, AdsModule...
 */
@Module({
	imports: [
		FacebookCampaignsModule, // Module quản lý Facebook Chiến dịch
		FacebookAdsetsModule, // Module quản lý Facebook Nhóm quảng cáo
	],
	controllers: [],
	providers: [],
	exports: [
		FacebookCampaignsModule,
		FacebookAdsetsModule,
	],
})
export class MarketingModule { }
