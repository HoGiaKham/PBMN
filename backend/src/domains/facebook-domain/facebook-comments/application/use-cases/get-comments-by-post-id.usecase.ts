import { Inject, Injectable } from "@nestjs/common";
import { IFacebookCommentRepository } from "../../domain/repositories/facebook-comment.repository.interface";
import { FacebookCommentEntity } from "../../domain/entities/facebook-comment.entity";

/**
 * Use case: Lấy danh sách comments theo postId
 */
@Injectable()
export class GetCommentsByPostIdUseCase {
  constructor(
    @Inject("IFacebookCommentRepository")
    private readonly commentRepository: IFacebookCommentRepository,
  ) {}

  async execute(
    postId: string,
    channelId?: string,
  ): Promise<FacebookCommentEntity[]> {
    return await this.commentRepository.findByPostId(postId, channelId);
  }
}

