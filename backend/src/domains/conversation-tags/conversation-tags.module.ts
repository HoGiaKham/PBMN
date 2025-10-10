import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConversationTagEntity } from "./entities/conversation-tag.entity";
import { ConversationTagsService } from "./conversation-tags.service";
import { ConversationTagsController } from "./conversation-tags.controller";
import { ConversationTagRepository } from "./repositories/conversation-tag.repository";
import { ConversationTagRepositoryToken } from "./repositories/conversation-tag.repository.interface";

@Module({
  imports: [TypeOrmModule.forFeature([ConversationTagEntity])],
  controllers: [ConversationTagsController],
  providers: [
    ConversationTagsService,
    {
      provide: ConversationTagRepositoryToken,
      useClass: ConversationTagRepository,
    },
  ],
  exports: [ConversationTagsService],
})
export class ConversationTagsModule {}

