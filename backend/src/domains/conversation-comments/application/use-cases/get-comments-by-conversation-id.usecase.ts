import { Inject, Injectable } from "@nestjs/common";
import { ConversationCommentEntity } from "../../domain/entities/conversation-comment.entity";
import {
  IConversationCommentRepository,
  ConversationCommentRepositoryToken,
} from "../../domain/repositories/conversation-comment.repository.interface";

/**
 * Use case: Lấy tất cả comments của một conversation
 */
@Injectable()
export class GetCommentsByConversationIdUseCase {
  constructor(
    @Inject(ConversationCommentRepositoryToken)
    private readonly commentRepository: IConversationCommentRepository,
  ) {}

  async execute(conversationId: string): Promise<ConversationCommentEntity[]> {
    return this.commentRepository.findByConversationId(conversationId);
  }
}
