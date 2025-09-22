import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookImagesController } from "./facebook-images.controller";
import { FacebookImagesService } from "./facebook-images.service";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, ChannelsModule],
  controllers: [FacebookImagesController],
  providers: [FacebookImagesService],
  exports: [FacebookImagesService],
})
export class FacebookImagesModule {}
