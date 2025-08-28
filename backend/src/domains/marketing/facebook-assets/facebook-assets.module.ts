import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookImagesController } from "./facebook-images.controller";
import { FacebookImagesService } from "./facebook-images.service";
import { FacebookPostsController } from "./facebook-posts.controller";
import { FacebookPostsService } from "./facebook-posts.service";
import { FacebookVideosController } from "./facebook-videos.controller";
import { FacebookVideosService } from "./facebook-videos.service";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, ChannelsModule],
  controllers: [
    FacebookVideosController,
    FacebookImagesController,
    FacebookPostsController,
  ],
  providers: [
    FacebookVideosService,
    FacebookImagesService,
    FacebookPostsService,
  ],
  exports: [FacebookVideosService, FacebookImagesService, FacebookPostsService],
})
export class FacebookAssetsModule {}
