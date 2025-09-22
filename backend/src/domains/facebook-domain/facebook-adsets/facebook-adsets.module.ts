import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookAdsetsController } from "./facebook-adsets.controller";
import { FacebookAdsetsService } from "./facebook-adsets.service";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule],
  controllers: [FacebookAdsetsController],
  providers: [FacebookAdsetsService],
  exports: [FacebookAdsetsService],
})
export class FacebookAdsetsModule {}
