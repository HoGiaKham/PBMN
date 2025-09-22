import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookGeoLocationController } from "./facebook-geo-location.controller";
import { FacebookGeoLocationService } from "./facebook-geo-location.service";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule],
  controllers: [FacebookGeoLocationController],
  providers: [FacebookGeoLocationService],
  exports: [FacebookGeoLocationService],
})
export class FacebookGeoLocationModule {}
