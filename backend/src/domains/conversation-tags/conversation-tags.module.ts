import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

// Entities
import { TagEntity } from "./entities/tag.entity";
import { ConversationTagPivotEntity } from "./entities/conversation-tag-pivot.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";

// Service
import { ConversationTagsService } from "./conversation-tags.service";

// Controller
import { ConversationTagsController } from "./conversation-tags.controller";

// Repositories
import { TagRepository } from "./repositories/tag.repository";
import { ConversationTagPivotRepository } from "./repositories/conversation-tag-pivot.repository";
import {
  TagRepositoryToken,
  ConversationTagPivotRepositoryToken,
} from "src/shared/tokens/di.tokens";

// WebSocket
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      TagEntity,
      ConversationTagPivotEntity,
      ConversationEntity,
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
