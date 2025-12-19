import { Inject, Injectable } from "@nestjs/common";
import {
  IConversationCommentRepository,
  ConversationCommentRepositoryToken,
} from "../../domain/repositories/conversation-comment.repository.interface";
import {
  PermissionDeniedException,
  ResourceNotFoundException,
} from "src/common/exceptions";

/**
 * Use case: Xóa comment
 * Chỉ cho phép người tạo comment được xóa
 */
@Injectable()
export class DeleteCommentUseCase {
  constructor(
    @Inject(ConversationCommentRepositoryToken)
    private readonly commentRepository: IConversationCommentRepository,
  ) {}

  async execute(userId: string, id: string): Promise<void> {
    const comment = await this.commentRepository.findById(id);

    if (!comment) {
      throw new ResourceNotFoundException("Comment", id);
    }

    // Check quyền: chỉ người tạo mới được xóa
    if (comment.createdBy !== userId) {
      throw new PermissionDeniedException("delete", "comment");
    }

    const deleted = await this.commentRepository.delete(id);
    if (!deleted) {
      throw new ResourceNotFoundException("Comment", id);
    }
  }
}
