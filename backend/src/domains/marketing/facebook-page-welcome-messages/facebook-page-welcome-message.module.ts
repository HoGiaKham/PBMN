import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PageWelcomeMessage } from "./entities/facebook-page-welcome-message.entity";
import { PageWelcomeMessageService } from "./facebook-page-welcome-message.service";
import { PageWelcomeMessageController } from "./facebook-page-welcome-message.controller";

@Module({
  imports: [TypeOrmModule.forFeature([PageWelcomeMessage])],
  providers: [PageWelcomeMessageService],
  controllers: [PageWelcomeMessageController],
})
export class PageWelcomeMessageModule {}
