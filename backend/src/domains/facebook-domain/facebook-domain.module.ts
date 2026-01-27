import { Module } from "@nestjs/common";
import { FacebookAdCreativesModule } from "./facebook-ad-creative/facebook-ad-creatives.module";
import { FacebookAdsCreatorModule } from "./facebook-ads-creator/facebook-ads-creator.module";
import { FacebookAdsModule } from "./facebook-ads/facebook-ads.module";
import { FacebookAdsetsModule } from "./facebook-adsets/facebook-adsets.module";
import { FacebookCampaignsModule } from "./facebook-campaigns/facebook-campaigns.module";
import { FacebookGeoLocationModule } from "./facebook-geo-location/facebook-geo-location.module";
import { FacebookImagesModule } from "./facebook-images/facebook-images.module";
import { FacebookInsightsModule } from "./facebook-insights/facebook-insights.module";
import { FacebookPostsModule } from "./facebook-posts/facebook-posts.module";
import { FacebookVideosModule } from "./facebook-videos/facebook-videos.module";
import { FacebookModule } from "./facebook/facebook.module";
import { FacebookPagesModule } from "./facebook-pages/facebook-pages.module";
import { FacebookAdAccountsModule } from "./facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookConversationModule } from "./facebook-conversations/facebook-conversation.module";
import { FacebookMessageModule } from "./facebook-messages/facebook-message.module";
import { FacebookWebhookModule } from "./facebook-webhook/facebook-webhook.module";
import { FacebookAttachmentsModule } from "./facebook-attachments/facebook-attachments.module";
import { FacebookCommentsModule } from "./facebook-comments/facebook-comments.module";
import { FacebookConversionModule } from "./facebook-conversion/facebook-conversion.module";

/**
 * MarketingModule
 * - Gom nhóm các tính năng liên quan tới Marketing
 * - Import các module con như FacebookCampaignsModule, AdSetsModule, AdsModule...
 */
@Module({
  imports: [
    FacebookModule, // Module quản lý tài khoản facebook
    FacebookPagesModule, // Module quản lý trang Facebook
    FacebookAdAccountsModule, // Module quản lý tài khoản Quảng cáo
    FacebookCampaignsModule, // Module quản lý Facebook Chiến dịch
    FacebookAdsetsModule, // Module quản lý Facebook Nhóm quảng cáo
    FacebookAdsModule, // Module quản lý Facebook Quảng cáo
    FacebookAdCreativesModule, // Module quản lý Facebook Creative
    FacebookVideosModule, // Module quản lý video
    FacebookImagesModule, // Module quản lý hình ảnh
    FacebookPostsModule, // Module quản lý bài viết
    FacebookInsightsModule, // Module insight cho tất cả asset
    FacebookGeoLocationModule, // Module liên quan đến địa điểm do Facebook cung cấp
    FacebookConversationModule, // Module quản lý cuộc hội thoại
    FacebookMessageModule, // Module quản lý tin nhắn
    FacebookAttachmentsModule, // Module quản lý Facebook attachments
    FacebookAdsCreatorModule, // Module tạo hàng loạt quảng cáo
    FacebookWebhookModule, // Module quản lý webhook Facebook
    FacebookCommentsModule, // Module quản lý Facebook comments
    FacebookConversionModule, // Module xử lý Facebook Conversion API
  ],
})
export class FacebookDomainModule {}
