import { Inject, Injectable } from "@nestjs/common";
import { IFacebookCommentRepository } from "../../domain/repositories/facebook-comment.repository.interface";
import { FacebookCommentEntity } from "../../domain/entities/facebook-comment.entity";

/**
 * Use case: Lấy comment theo Facebook commentId
 */
@Injectable()
export class GetCommentByCommentIdUseCase {
  constructor(
    @Inject("IFacebookCommentRepository")
    private readonly commentRepository: IFacebookCommentRepository,
  ) {}

  async execute(commentId: string): Promise<FacebookCommentEntity | null> {
    return await this.commentRepository.findByCommentId(commentId);
  }
}

