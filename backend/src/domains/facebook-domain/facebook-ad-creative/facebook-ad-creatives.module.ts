import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookAdCreativesController } from "./facebook-ad-creatives.controller";
import { FacebookAdCreativesService } from "./facebook-ad-creatives.service";
import { NotificationsModule } from "src/domains/notifications/notifications.module";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, NotificationsModule],
  controllers: [FacebookAdCreativesController],
  providers: [FacebookAdCreativesService],
  exports: [FacebookAdCreativesService],
})
export class FacebookAdCreativesModule {}
