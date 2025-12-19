import { Inject, Injectable } from "@nestjs/common";
import {
  IConversationCommentRepository,
  ConversationCommentRepositoryToken,
} from "../../domain/repositories/conversation-comment.repository.interface";

/**
 * Use case: Xóa tất cả comments của một conversation
 */
@Injectable()
export class DeleteCommentsByConversationIdUseCase {
  constructor(
    @Inject(ConversationCommentRepositoryToken)
    private readonly commentRepository: IConversationCommentRepository,
  ) {}

  async execute(conversationId: string): Promise<number> {
    return this.commentRepository.deleteByConversationId(conversationId);
  }
}
