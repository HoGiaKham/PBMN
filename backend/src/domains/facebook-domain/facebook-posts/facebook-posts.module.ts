import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookPostsController } from "./interface/controllers/facebook-posts.controller";
import { GetPagePostsUseCase } from "./application/use-cases/get-page-posts.usecase";
import { GetPagePostDetailUseCase } from "./application/use-cases/get-page-post-detail.usecase";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, ChannelsModule],
  controllers: [FacebookPostsController],
  providers: [GetPagePostsUseCase, GetPagePostDetailUseCase],
  exports: [GetPagePostsUseCase, GetPagePostDetailUseCase],
})
export class FacebookPostsModule {}
