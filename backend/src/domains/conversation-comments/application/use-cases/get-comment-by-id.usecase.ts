import { Inject, Injectable } from "@nestjs/common";
import { ConversationCommentEntity } from "../../domain/entities/conversation-comment.entity";
import {
  IConversationCommentRepository,
  ConversationCommentRepositoryToken,
} from "../../domain/repositories/conversation-comment.repository.interface";
import { ResourceNotFoundException } from "src/common/exceptions";

/**
 * Use case: Lấy một comment theo ID
 */
@Injectable()
export class GetCommentByIdUseCase {
  constructor(
    @Inject(ConversationCommentRepositoryToken)
    private readonly commentRepository: IConversationCommentRepository,
  ) {}

  async execute(id: string): Promise<ConversationCommentEntity> {
    const comment = await this.commentRepository.findById(id);

    if (!comment) {
      throw new ResourceNotFoundException("Comment", id);
    }

    return comment;
  }
}
