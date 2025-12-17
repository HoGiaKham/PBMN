import { Inject, Injectable } from "@nestjs/common";
import { ResourceNotFoundException } from "src/common/exceptions";
import { IFacebookCommentRepository } from "../../domain/repositories/facebook-comment.repository.interface";
import { FacebookCommentEntity } from "../../domain/entities/facebook-comment.entity";

/**
 * Use case: Lấy comment theo ID
 */
@Injectable()
export class GetCommentByIdUseCase {
  constructor(
    @Inject("IFacebookCommentRepository")
    private readonly commentRepository: IFacebookCommentRepository,
  ) {}

  async execute(id: string): Promise<FacebookCommentEntity> {
    const comment = await this.commentRepository.findById(id);

    if (!comment) {
      throw new ResourceNotFoundException("FacebookComment", id);
    }

    return comment;
  }
}

