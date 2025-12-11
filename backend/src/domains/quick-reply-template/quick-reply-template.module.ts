import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { QuickReplyTemplateEntity } from "./domain/entities/quick-reply-template.entity";
import { QuickReplyTemplateMessageEntity } from "./domain/entities/quick-reply-template-message.entity";
import { QuickReplyTemplateTopicEntity } from "./domain/entities/quick-reply-template-topic.entity";
import { QuickReplyTemplateController } from "./interface/controllers/quick-reply-template.controller";
import { QuickReplyTemplateRepository } from "./domain/repositories/quick-reply-template.repository";
import { QuickReplyTemplateTopicRepository } from "./domain/repositories/quick-reply-template-topic.repository";
import {
  QuickReplyTemplateRepositoryToken,
  QuickReplyTemplateTopicRepositoryToken,
} from "src/shared/tokens/di.tokens";
// Topic use cases
import { GetTopicsByChannelIdUseCase } from "./application/use-cases/topics/get-topics-by-channel-id.usecase";
import { GetTopicsByChannelIdsUseCase } from "./application/use-cases/topics/get-topics-by-channel-ids.usecase";
import { CreateTopicUseCase } from "./application/use-cases/topics/create-topic.usecase";
import { UpdateTopicUseCase } from "./application/use-cases/topics/update-topic.usecase";
import { DeleteTopicUseCase } from "./application/use-cases/topics/delete-topic.usecase";
// Template use cases
import { CreateTemplateUseCase } from "./application/use-cases/templates/create-template.usecase";
import { FindTemplateByIdUseCase } from "./application/use-cases/templates/find-template-by-id.usecase";
import { FindTemplatesByChannelIdUseCase } from "./application/use-cases/templates/find-templates-by-channel-id.usecase";
import { FindTemplatesByChannelIdsUseCase } from "./application/use-cases/templates/find-templates-by-channel-ids.usecase";
import { UpdateTemplateUseCase } from "./application/use-cases/templates/update-template.usecase";
import { DeleteTemplateUseCase } from "./application/use-cases/templates/delete-template.usecase";
// Sync use case
import { SyncTemplatesUseCase } from "./application/use-cases/sync/sync-templates.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      QuickReplyTemplateEntity,
      QuickReplyTemplateMessageEntity,
      QuickReplyTemplateTopicEntity,
    ]),
  ],
  controllers: [QuickReplyTemplateController],
  providers: [
    {
      provide: QuickReplyTemplateRepositoryToken,
      useClass: QuickReplyTemplateRepository,
    },
    {
      provide: QuickReplyTemplateTopicRepositoryToken,
      useClass: QuickReplyTemplateTopicRepository,
    },
    // Topic use cases
    GetTopicsByChannelIdUseCase,
    GetTopicsByChannelIdsUseCase,
    CreateTopicUseCase,
    UpdateTopicUseCase,
    DeleteTopicUseCase,
    // Template use cases
    CreateTemplateUseCase,
    FindTemplateByIdUseCase,
    FindTemplatesByChannelIdUseCase,
    FindTemplatesByChannelIdsUseCase,
    UpdateTemplateUseCase,
    DeleteTemplateUseCase,
    // Sync use case
    SyncTemplatesUseCase,
  ],
  exports: [
    QuickReplyTemplateRepositoryToken,
    QuickReplyTemplateTopicRepositoryToken,
    // Export use cases for other modules
    FindTemplatesByChannelIdsUseCase,
    FindTemplatesByChannelIdUseCase,
  ],
})
export class QuickReplyTemplateModule {}
