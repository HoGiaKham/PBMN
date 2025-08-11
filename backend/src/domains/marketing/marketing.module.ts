import { Module } from '@nestjs/common';
import { FacebookCampaignsModule } from './facebook-campaigns/facebook-campaigns.module';
/**
 * MarketingModule
 * - Gom nhóm các tính năng liên quan tới Marketing
 * - Import các module con như FacebookCampaignsModule, AdSetsModule, AdsModule...
 */
@Module({
	imports: [
		FacebookCampaignsModule, // Module quản lý Facebook Campaigns
	],
	controllers: [],
	providers: [],
	exports: [
		FacebookCampaignsModule,
	],
})
export class MarketingModule { }
