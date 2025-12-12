import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { AccountsModule } from "src/domains/accounts/accounts.module";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { GetConversationByPsidUseCase } from "./application/use-cases/get-conversation-by-psid.usecase";
import { FindExistingConversationIdsUseCase } from "./application/use-cases/find-existing-conversation-ids.usecase";
import { UpsertConversationUseCase } from "./application/use-cases/upsert-conversation.usecase";
import { UpsertManyConversationsUseCase } from "./application/use-cases/upsert-many-conversations.usecase";
import { GetConversationsFromFacebookByPageIdUseCase } from "./application/use-cases/get-conversations-from-facebook-by-page-id.usecase";
import { GetConversationByIdUseCase } from "./application/use-cases/get-conversation-by-id.usecase";
import { CreateOrUpdateConversationUseCase } from "./application/use-cases/create-or-update-conversation.usecase";
import { UpdateConversationBatchUseCase } from "./application/use-cases/update-conversation-batch.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([ConversationEntity]),
    HttpModule,
    AccountsModule,
    ChannelsModule,
  ],
  controllers: [],
  providers: [
    GetConversationByPsidUseCase,
    FindExistingConversationIdsUseCase,
    UpsertConversationUseCase,
    UpsertManyConversationsUseCase,
    GetConversationsFromFacebookByPageIdUseCase,
    GetConversationByIdUseCase,
    CreateOrUpdateConversationUseCase,
    UpdateConversationBatchUseCase,
  ],
  exports: [
    GetConversationByPsidUseCase,
    FindExistingConversationIdsUseCase,
    UpsertConversationUseCase,
    UpsertManyConversationsUseCase,
    GetConversationsFromFacebookByPageIdUseCase,
    GetConversationByIdUseCase,
    CreateOrUpdateConversationUseCase,
    UpdateConversationBatchUseCase,
  ],
})
export class FacebookConversationModule {}
