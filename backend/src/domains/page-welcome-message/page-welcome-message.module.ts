import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PageWelcomeMessage } from "./entities/page-welcome-message.entity";
import { PageWelcomeMessageService } from "./page-welcome-message.service";
import { PageWelcomeMessageController } from "./page-welcome-message.controller";

@Module({
  imports: [TypeOrmModule.forFeature([PageWelcomeMessage])],
  providers: [PageWelcomeMessageService],
  controllers: [PageWelcomeMessageController],
})
export class PageWelcomeMessageModule {}
