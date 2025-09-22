import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FacebookAdsProvider } from "./facebook-ads-provider";

@Module({
  imports: [HttpModule],
  providers: [
    {
      provide: "IFacebookAdsProvider",
      useClass: FacebookAdsProvider,
    },
  ],
  exports: ["IFacebookAdsProvider"],
})
export class FacebookAutomationModule {}
