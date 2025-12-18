import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookVideosController } from "./interface/controllers/facebook-videos.controller";
import { GetVideosUseCase } from "./application/use-cases/get-videos.usecase";
import { UploadVideoUseCase } from "./application/use-cases/upload-video.usecase";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, ChannelsModule],
  controllers: [FacebookVideosController],
  providers: [GetVideosUseCase, UploadVideoUseCase],
  exports: [GetVideosUseCase, UploadVideoUseCase],
})
export class FacebookVideosModule {}
