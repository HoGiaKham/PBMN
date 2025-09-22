import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookAdsetsModule } from "../facebook-adsets/facebook-adsets.module";
import { FacebookCampaignsModule } from "../facebook-campaigns/facebook-campaigns.module";
import { FacebookAdsScaleService } from "./facebook-ad-scale.service";
import { FacebookAdActionController } from "./facebook-ad-action.controller";
import { FacebookAdAccountsModule } from "../facebook-ad-accounts/facebook-ad-accounts.module";
import { AdActionLogService } from "./ad-action-log.service";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AdActionLog } from "./entities/ad-action-log.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([AdActionLog]),
    HttpModule,
    NotificationsModule,
    WebsocketModule,
    FacebookAdAccountsModule,
    FacebookCampaignsModule,
    FacebookAdsetsModule,
  ],
  controllers: [FacebookAdActionController],
  providers: [AdActionLogService, FacebookAdsScaleService],
  exports: [AdActionLogService, FacebookAdsScaleService],
})
export class FacebookAdActionModule {}
