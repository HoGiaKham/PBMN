import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

// Entities
import { ConversationQuickReplyTemplateEntity } from "./entities/conversation-quick-reply-template.entity";
import { TemplateMessageEntity } from "./entities/template-message.entity";

// Service
import { ConversationQuickReplyTemplateService } from "./conversation-quick-reply-template.service";

// Controller
import { ConversationQuickReplyTemplateController } from "./conversation-quick-reply-template.controller";

// Repositories
import { ConversationQuickReplyTemplateRepository } from "./repositories/conversation-quick-reply-template.repository";
import { ConversationQuickReplyTemplateRepositoryToken } from "./repositories/conversation-quick-reply-template.repository.interface";

@Module({
  imports: [TypeOrmModule.forFeature([ConversationQuickReplyTemplateEntity, TemplateMessageEntity])],
  controllers: [ConversationQuickReplyTemplateController],
  providers: [
    ConversationQuickReplyTemplateService,
    {
      provide: ConversationQuickReplyTemplateRepositoryToken,
      useClass: ConversationQuickReplyTemplateRepository,
    },
  ],
  exports: [ConversationQuickReplyTemplateService, ConversationQuickReplyTemplateRepositoryToken],
})
export class ConversationQuickReplyTemplateModule {}
