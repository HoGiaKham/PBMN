import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookVideosController } from "./facebook-videos.controller";
import { FacebookVideosService } from "./facebook-videos.service";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, ChannelsModule],
  controllers: [FacebookVideosController],
  providers: [FacebookVideosService],
  exports: [FacebookVideosService],
})
export class FacebookVideosModule {}
