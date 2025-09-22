import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookAdsController } from "./facebook-ads.controller";
import { FacebookAdsService } from "./facebook-ads.service";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookCampaignsModule } from "../facebook-campaigns/facebook-campaigns.module";
import { FacebookAdsetsModule } from "../facebook-adsets/facebook-adsets.module";

@Module({
  imports: [
    HttpModule,
    NotificationsModule,
    WebsocketModule,
    FacebookAdAccountsModule,
    FacebookCampaignsModule,
    FacebookAdsetsModule,
  ],
  controllers: [FacebookAdsController],
  providers: [FacebookAdsService],
  exports: [FacebookAdsService],
})
export class FacebookAdsModule {}
