import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookAdsController } from "./interface/controllers/facebook-ads.controller";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookCampaignsModule } from "../facebook-campaigns/facebook-campaigns.module";
import { FacebookAdsetsModule } from "../facebook-adsets/facebook-adsets.module";
import { GetAdsForWorkflowUseCase } from "./application/use-cases/get-ads-for-workflow.usecase";
import { GetAdsUseCase } from "./application/use-cases/get-ads.usecase";
import { CreateAdUseCase } from "./application/use-cases/create-ad.usecase";
import { UpdateAdStatusUseCase } from "./application/use-cases/update-ad-status.usecase";
import { GetDetailAdsUseCase } from "./application/use-cases/get-detail-ads.usecase";
import { CreateQuickAdsUseCase } from "./application/use-cases/create-quick-ads.usecase";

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
  providers: [
    GetAdsForWorkflowUseCase,
    GetAdsUseCase,
    CreateAdUseCase,
    UpdateAdStatusUseCase,
    GetDetailAdsUseCase,
    CreateQuickAdsUseCase,
  ],
  exports: [
    GetAdsForWorkflowUseCase,
    GetAdsUseCase,
    CreateAdUseCase,
    UpdateAdStatusUseCase,
    GetDetailAdsUseCase,
    CreateQuickAdsUseCase,
  ],
})
export class FacebookAdsModule {}
