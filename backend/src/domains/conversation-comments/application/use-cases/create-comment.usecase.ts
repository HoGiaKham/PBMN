import { Inject, Injectable } from "@nestjs/common";
import { ConversationCommentEntity } from "../../domain/entities/conversation-comment.entity";
import { CreateConversationCommentDto } from "../dto/create-conversation-comment.dto";
import {
  IConversationCommentRepository,
  ConversationCommentRepositoryToken,
} from "../../domain/repositories/conversation-comment.repository.interface";

/**
 * Use case: Tạo comment mới
 */
@Injectable()
export class CreateCommentUseCase {
  constructor(
    @Inject(ConversationCommentRepositoryToken)
    private readonly commentRepository: IConversationCommentRepository,
  ) {}

  async execute(
    userId: string,
    dto: CreateConversationCommentDto,
  ): Promise<ConversationCommentEntity> {
    return this.commentRepository.createWithCreator({
      conversationId: dto.conversationId,
      content: dto.content,
      createdBy: userId,
    });
  }
}
