import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookAdsetsModule } from "../facebook-adsets/facebook-adsets.module";
import { FacebookCampaignsModule } from "../facebook-campaigns/facebook-campaigns.module";
import { FacebookAdsScaleService } from "./facebook-ad-scale.service";
import { FacebookAdActionController } from "./facebook-ad-action.controller";
import { FacebookAdAccountsModule } from "../facebook-ad-accounts/facebook-ad-accounts.module";

@Module({
  imports: [
    HttpModule,
    NotificationsModule,
    WebsocketModule,
    FacebookAdAccountsModule,
    FacebookCampaignsModule,
    FacebookAdsetsModule,
  ],
  controllers: [FacebookAdActionController],
  providers: [FacebookAdsScaleService],
  exports: [FacebookAdsScaleService],
})
export class FacebookAdActionModule {}
