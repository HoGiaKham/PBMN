import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ConversationCommentEntity } from "./domain/entities/conversation-comment.entity";
import { ConversationCommentsController } from "./interface/controllers/conversation-comments.controller";
import { ConversationCommentRepository } from "./domain/repositories/conversation-comment.repository";
import { ConversationCommentRepositoryToken } from "src/shared/tokens/di.tokens";
import { GetCommentsByConversationIdUseCase } from "./application/use-cases/get-comments-by-conversation-id.usecase";
import { GetCommentByIdUseCase } from "./application/use-cases/get-comment-by-id.usecase";
import { CreateCommentUseCase } from "./application/use-cases/create-comment.usecase";
import { UpdateCommentUseCase } from "./application/use-cases/update-comment.usecase";
import { DeleteCommentUseCase } from "./application/use-cases/delete-comment.usecase";
import { DeleteCommentsByConversationIdUseCase } from "./application/use-cases/delete-comments-by-conversation-id.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([ConversationCommentEntity])],
  controllers: [ConversationCommentsController],
  providers: [
    {
      provide: ConversationCommentRepositoryToken,
      useClass: ConversationCommentRepository,
    },
    GetCommentsByConversationIdUseCase,
    GetCommentByIdUseCase,
    CreateCommentUseCase,
    UpdateCommentUseCase,
    DeleteCommentUseCase,
    DeleteCommentsByConversationIdUseCase,
  ],
  exports: [
    GetCommentsByConversationIdUseCase,
    GetCommentByIdUseCase,
    CreateCommentUseCase,
    UpdateCommentUseCase,
    DeleteCommentUseCase,
    DeleteCommentsByConversationIdUseCase,
  ],
})
export class ConversationCommentsModule {}
