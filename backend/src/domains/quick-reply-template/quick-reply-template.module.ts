import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { QuickReplyTemplateEntity } from "./entities/quick-reply-template.entity";
import { QuickReplyTemplateMessageEntity } from "./entities/quick-reply-template-message.entity";
import { QuickReplyTemplateTopicEntity } from "./entities/quick-reply-template-topic.entity";
import { QuickReplyTemplateService } from "./quick-reply-template.service";
import { QuickReplyTemplateController } from "./quick-reply-template.controller";
import { QuickReplyTemplateRepository } from "./repositories/quick-reply-template.repository";
import { QuickReplyTemplateTopicRepository } from "./repositories/quick-reply-template-topic.repository";
import {
  QuickReplyTemplateRepositoryToken,
  QuickReplyTemplateTopicRepositoryToken,
} from "src/shared/tokens/di.tokens";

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
export class QuickReplyTemplateModule { }
