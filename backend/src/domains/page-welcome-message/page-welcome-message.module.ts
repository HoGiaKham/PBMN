import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { PageWelcomeMessage } from "./domain/entities/page-welcome-message.entity";
import { PageWelcomeMessageController } from "./interface/controllers/page-welcome-message.controller";
import { CreateOrUpdatePageWelcomeMessageUseCase } from "./application/use-cases/create-or-update-page-welcome-message.usecase";
import { FindAllPageWelcomeMessagesUseCase } from "./application/use-cases/find-all-page-welcome-messages.usecase";
import { FindOnePageWelcomeMessageUseCase } from "./application/use-cases/find-one-page-welcome-message.usecase";
import { RemovePageWelcomeMessageUseCase } from "./application/use-cases/remove-page-welcome-message.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([PageWelcomeMessage])],
  providers: [
    CreateOrUpdatePageWelcomeMessageUseCase,
    FindAllPageWelcomeMessagesUseCase,
    FindOnePageWelcomeMessageUseCase,
    RemovePageWelcomeMessageUseCase,
  ],
  controllers: [PageWelcomeMessageController],
})
export class PageWelcomeMessageModule {}
