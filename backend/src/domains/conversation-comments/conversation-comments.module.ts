import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConversationCommentEntity } from "./entities/conversation-comment.entity";
import { ConversationCommentsService } from "./conversation-comments.service";
import { ConversationCommentsController } from "./conversation-comments.controller";
import { ConversationCommentRepository } from "./repositories/conversation-comment.repository";
import { ConversationCommentRepositoryToken } from "./repositories/conversation-comment.repository.interface";

@Module({
  imports: [TypeOrmModule.forFeature([ConversationCommentEntity])],
  controllers: [ConversationCommentsController],
  providers: [
    ConversationCommentsService,
    {
      provide: ConversationCommentRepositoryToken,
      useClass: ConversationCommentRepository,
    },
  ],
  exports: [ConversationCommentsService],
})
export class ConversationCommentsModule {}

