import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

// Entities
import { TagEntity } from "./domain/entities/tag.entity";
import { ConversationTagPivotEntity } from "./domain/entities/conversation-tag-pivot.entity";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";

// Controller
import { ConversationTagsController } from "./interface/controllers/conversation-tags.controller";

// Repositories
import { TagRepository } from "./domain/repositories/tag.repository";
import { ConversationTagPivotRepository } from "./domain/repositories/conversation-tag-pivot.repository";
import {
  TagRepositoryToken,
  ConversationTagPivotRepositoryToken,
} from "src/shared/tokens/di.tokens";

// WebSocket
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";

// Services
import { TagSlugService } from "./application/services/tag-slug.service";

// Use cases
import { GetTagsByChannelIdUseCase } from "./application/use-cases/get-tags-by-channel-id.usecase";
import { GetTagsByChannelIdsUseCase } from "./application/use-cases/get-tags-by-channel-ids.usecase";
import { CreateTagUseCase } from "./application/use-cases/create-tag.usecase";
import { UpdateTagUseCase } from "./application/use-cases/update-tag.usecase";
import { DeleteTagUseCase } from "./application/use-cases/delete-tag.usecase";
import { GetConversationTagsUseCase } from "./application/use-cases/get-conversation-tags.usecase";
import { AssignTagUseCase } from "./application/use-cases/assign-tag.usecase";
import { UnassignTagUseCase } from "./application/use-cases/unassign-tag.usecase";
import { SyncTagsUseCase } from "./application/use-cases/sync-tags.usecase";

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
    // Repositories
    {
      provide: TagRepositoryToken,
      useClass: TagRepository,
    },
    {
      provide: ConversationTagPivotRepositoryToken,
      useClass: ConversationTagPivotRepository,
    },
    // Helper services
    TagSlugService,
    // Use cases
    GetTagsByChannelIdUseCase,
    GetTagsByChannelIdsUseCase,
    CreateTagUseCase,
    UpdateTagUseCase,
    DeleteTagUseCase,
    GetConversationTagsUseCase,
    AssignTagUseCase,
    UnassignTagUseCase,
    SyncTagsUseCase,
  ],
  exports: [
    ConversationTagPivotRepositoryToken,
    GetTagsByChannelIdUseCase,
    GetTagsByChannelIdsUseCase,
    CreateTagUseCase,
    UpdateTagUseCase,
    DeleteTagUseCase,
    GetConversationTagsUseCase,
    AssignTagUseCase,
    UnassignTagUseCase,
    SyncTagsUseCase,
  ],
})
export class ConversationTagsModule {}
