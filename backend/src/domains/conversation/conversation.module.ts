import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConversationEntity } from "./entities/conversation.entity";
import { ConversationService } from "./conversation.service";
import { ConversationController } from "./conversation.controller";
import { ConversationRepository } from "./repositories/conversation.repository";
import { ConversationRepositoryToken } from "./repositories/conversation.repository.interface";
import { ConversationAdClickEntity } from "../conversation-ad-clicks/entities/conversation-ad-click.entity";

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
  ],
  exports: [ConversationService, ConversationRepositoryToken],
})
export class ConversationModule {}
