import { Inject, Injectable } from "@nestjs/common";
import { IFacebookCommentRepository } from "../../domain/repositories/facebook-comment.repository.interface";
import { FacebookCommentEntity } from "../../domain/entities/facebook-comment.entity";

/**
 * Use case: Lấy danh sách comments theo channelId
 */
@Injectable()
export class GetCommentsByChannelIdUseCase {
  constructor(
    @Inject("IFacebookCommentRepository")
    private readonly commentRepository: IFacebookCommentRepository,
  ) {}

  async execute(
    channelId: string,
    limit: number = 50,
    offset: number = 0,
  ): Promise<FacebookCommentEntity[]> {
    return await this.commentRepository.findByChannelId(
      channelId,
      limit,
      offset,
    );
  }
}

