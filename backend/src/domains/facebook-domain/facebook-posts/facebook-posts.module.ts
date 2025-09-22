import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookPostsController } from "./facebook-posts.controller";
import { FacebookPostsService } from "./facebook-posts.service";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, ChannelsModule],
  controllers: [FacebookPostsController],
  providers: [FacebookPostsService],
  exports: [FacebookPostsService],
})
export class FacebookPostsModule {}
