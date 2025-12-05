import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConversationEntity } from "./entities/conversation.entity";
import { ConversationService } from "./conversation.service";
import { ConversationController } from "./conversation.controller";
import { ConversationRepository } from "./repositories/conversation.repository";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { ConversationAdClickEntity } from "../conversation-ad-clicks/entities/conversation-ad-click.entity";
import { MarkConversationAsUnreadUseCase } from "./application/use-cases/mark-conversation-as-unread.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([ConversationEntity, ConversationAdClickEntity]),
  ],
  controllers: [ConversationController],
  providers: [
    ConversationService,
    {
      provide: ConversationRepositoryToken,
      useClass: ConversationRepository,
    },
    MarkConversationAsUnreadUseCase,
  ],
  exports: [ConversationService, ConversationRepositoryToken],
})
export class ConversationModule {}
