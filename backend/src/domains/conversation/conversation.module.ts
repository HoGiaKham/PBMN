import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConversationEntity } from "./domain/entities/conversation.entity";
import { ConversationController } from "./interface/controllers/conversation.controller";
import { ConversationRepository } from "./domain/repositories/conversation.repository";
import { ConversationRepositoryToken } from "src/shared/tokens/di.tokens";
import { ConversationAdClickEntity } from "../conversation-ad-clicks/entities/conversation-ad-click.entity";
import { MarkConversationAsUnreadUseCase } from "./application/use-cases/mark-conversation-as-unread.usecase";
import { GetConversationMetadataUseCase } from "./application/use-cases/get-conversation-metadata.usecase";
import { GetConversationByIdUseCase } from "./application/use-cases/get-conversation-by-id.usecase";
import { SearchConversationsUseCase } from "./application/use-cases/search-conversations.usecase";
import { MarkConversationAsReadUseCase } from "./application/use-cases/mark-conversation-as-read.usecase";
import { AssignConversationUseCase } from "./application/use-cases/assign-conversation.usecase";
import { UnassignConversationUseCase } from "./application/use-cases/unassign-conversation.usecase";
import { TelesalesTaskEntity } from "../telesales/domain/entities/telesales-task.entity";
import { OrderEntity } from "../orders/domain/entities/order.entity";
import { ConversationTagsModule } from "../conversation-tags/conversation-tags.module";
import { UsersModule } from "../users/users.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { GetConversationByPsidUseCase } from "../facebook-domain/facebook-conversations/application/use-cases/get-conversation-by-psid.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ConversationEntity,
      ConversationAdClickEntity,
      TelesalesTaskEntity,
      OrderEntity,
    ]),
    ConversationTagsModule,
    UsersModule,
    WebsocketModule,
  ],
  controllers: [ConversationController],
  providers: [
    {
      provide: ConversationRepositoryToken,
      useClass: ConversationRepository,
    },
    GetConversationByIdUseCase,
    GetConversationMetadataUseCase,
    MarkConversationAsUnreadUseCase,
    MarkConversationAsReadUseCase,
    SearchConversationsUseCase,
    AssignConversationUseCase,
    UnassignConversationUseCase,
    GetConversationByPsidUseCase,
  ],
  exports: [ConversationRepositoryToken],
})
export class ConversationModule {}
