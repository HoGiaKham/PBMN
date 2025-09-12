import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookVideosController } from "./facebook-create-ads.controller";
import { FacebookVideosService } from "./facebook-create-ads.service";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, ChannelsModule],
  controllers: [FacebookVideosController],
  providers: [FacebookVideosService],
  exports: [FacebookVideosService],
})
export class FacebookVideosModule {}
