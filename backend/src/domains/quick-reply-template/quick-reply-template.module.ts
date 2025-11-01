import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

// Entities
import { QuickReplyTemplateEntity } from "./entities/quick-reply-template.entity";
import { QuickReplyTemplateMessageEntity } from "./entities/quick-reply-template-message.entity";
import { QuickReplyTemplateTopicEntity } from "./entities/quick-reply-template-topic.entity";

// Service
import { QuickReplyTemplateService } from "./quick-reply-template.service";

// Controller
import { QuickReplyTemplateController } from "./quick-reply-template.controller";

// Repositories
import { QuickReplyTemplateRepository } from "./repositories/quick-reply-template.repository";
import { QuickReplyTemplateRepositoryToken } from "./repositories/quick-reply-template.repository.interface";
import { QuickReplyTemplateTopicRepository } from "./repositories/quick-reply-template-topic.repository";
import { QuickReplyTemplateTopicRepositoryToken } from "./repositories/quick-reply-template-topic.repository.interface";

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
    QuickReplyTemplateService,
    {
      provide: QuickReplyTemplateRepositoryToken,
      useClass: QuickReplyTemplateRepository,
    },
    {
      provide: QuickReplyTemplateTopicRepositoryToken,
      useClass: QuickReplyTemplateTopicRepository,
    },
  ],
  exports: [
    QuickReplyTemplateService,
    QuickReplyTemplateRepositoryToken,
    QuickReplyTemplateTopicRepositoryToken,
  ],
})
export class QuickReplyTemplateModule {}
