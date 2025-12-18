import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookImagesController } from "./interface/controllers/facebook-images.controller";
import { GetImagesUseCase } from "./application/use-cases/get-images.usecase";
import { GetPageImagesUseCase } from "./application/use-cases/get-page-images.usecase";
import { UploadImageUseCase } from "./application/use-cases/upload-image.usecase";

@Module({
  imports: [HttpModule, FacebookAdAccountsModule, ChannelsModule],
  controllers: [FacebookImagesController],
  providers: [GetImagesUseCase, GetPageImagesUseCase, UploadImageUseCase],
  exports: [GetImagesUseCase, GetPageImagesUseCase, UploadImageUseCase],
})
export class FacebookImagesModule {}
