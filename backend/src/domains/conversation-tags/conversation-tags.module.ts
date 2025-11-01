import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

// Entities
import { TagEntity } from "./entities/tag.entity";
import { ConversationTagPivotEntity } from "./entities/conversation-tag-pivot.entity";
import { FacebookConversationEntity } from "src/domains/facebook-domain/facebook-conversations/entities/facebook-conversation.entity";

// Service
import { ConversationTagsService } from "./conversation-tags.service";

// Controller
import { ConversationTagsController } from "./conversation-tags.controller";

// Repositories
import { TagRepository } from "./repositories/tag.repository";
import { TagRepositoryToken } from "./repositories/tag.repository.interface";
import { ConversationTagPivotRepository } from "./repositories/conversation-tag-pivot.repository";
import { ConversationTagPivotRepositoryToken } from "./repositories/conversation-tag-pivot.repository.interface";

// WebSocket
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TagEntity,
      ConversationTagPivotEntity,
      FacebookConversationEntity,
    ]),
    WebsocketModule,
  ],
  controllers: [ConversationTagsController],
  providers: [
    ConversationTagsService,
    {
      provide: TagRepositoryToken,
      useClass: TagRepository,
    },
    {
      provide: ConversationTagPivotRepositoryToken,
      useClass: ConversationTagPivotRepository,
    },
  ],
  exports: [
    ConversationTagsService,
    ConversationTagPivotRepositoryToken, // Export để modules khác có thể inject repository
  ],
})
export class ConversationTagsModule {}
