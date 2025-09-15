import { Module } from "@nestjs/common";
import { PageWelcomeMessageModule } from "./facebok-page-welcome-messages/facebook-page-welcome-message.module";
import { FacebookAdCreativesModule } from "./facebook-ad-creative/facebook-ad-creatives.module";
import { FacebookAdsModule } from "./facebook-ads/facebook-ads.module";
import { FacebookAdsetsModule } from "./facebook-adsets/facebook-adsets.module";
import { FacebookCampaignsModule } from "./facebook-campaigns/facebook-campaigns.module";
import { FacebookGeoLocationModule } from "./facebook-geo-location/facebook-geo-location.module";
import { FacebookImagesModule } from "./facebook-images/facebook-images.module";
import { FacebookInsightsModule } from "./facebook-insights/facebook-insights.module";
import { FacebookPostsModule } from "./facebook-posts/facebook-posts.module";
import { FacebookVideosModule } from "./facebook-videos/facebook-videos.module";
import { TemplateCampaignModule } from "./template-campaigns/template-campaigns.module";
import { FacebookAdsCreatorModule } from "./facebook-ads-creator/facebook-ads-creator.module";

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
    FacebookVideosModule, // Module quản lý video
    FacebookImagesModule, // Module quản lý hình ảnh
    FacebookPostsModule, // Module quản lý bài viết
    FacebookInsightsModule, // Module insight cho tất cả asset
    FacebookGeoLocationModule, // Module liên quan đến địa điểm do Facebook cung cấp
    PageWelcomeMessageModule, // Module hỗ trợ quản lý mẫu tin nhắn quảng cáo
    TemplateCampaignModule, // Module lưu cấu hình cần thiết để tạo nhanh quang cáo
    FacebookAdsCreatorModule, // Module tạo hàng loạt quảng cáo
  ],
})
export class MarketingModule {}
