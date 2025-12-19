import { Inject, Injectable } from "@nestjs/common";
import { ConversationCommentEntity } from "../../domain/entities/conversation-comment.entity";
import { UpdateConversationCommentDto } from "../dto/update-conversation-comment.dto";
import {
  IConversationCommentRepository,
  ConversationCommentRepositoryToken,
} from "../../domain/repositories/conversation-comment.repository.interface";
import {
  PermissionDeniedException,
  ResourceNotFoundException,
} from "src/common/exceptions";

/**
 * Use case: Cập nhật comment
 * Chỉ cho phép người tạo comment được edit
 */
@Injectable()
export class UpdateCommentUseCase {
  constructor(
    @Inject(ConversationCommentRepositoryToken)
    private readonly commentRepository: IConversationCommentRepository,
  ) {}

  async execute(
    userId: string,
    id: string,
    dto: UpdateConversationCommentDto,
  ): Promise<ConversationCommentEntity> {
    const comment = await this.commentRepository.findById(id);

    if (!comment) {
      throw new ResourceNotFoundException("Comment", id);
    }

    // Check quyền: chỉ người tạo mới được edit
    if (comment.createdBy !== userId) {
      throw new PermissionDeniedException("edit", "comment");
    }

    await this.commentRepository.update(id, { content: dto.content });

    const updatedComment = await this.commentRepository.findById(id);
    if (!updatedComment) {
      throw new ResourceNotFoundException("Comment", id);
    }

    return updatedComment;
  }
}
