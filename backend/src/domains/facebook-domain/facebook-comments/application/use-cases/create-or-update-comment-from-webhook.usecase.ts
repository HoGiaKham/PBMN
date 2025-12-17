import { Inject, Injectable, Logger } from "@nestjs/common";
import { IFacebookCommentRepository } from "../../domain/repositories/facebook-comment.repository.interface";
import { FacebookCommentEntity } from "../../domain/entities/facebook-comment.entity";

/**
 * Use case: Tạo hoặc cập nhật comment từ webhook payload
 */
@Injectable()
export class CreateOrUpdateCommentFromWebhookUseCase {
  private readonly logger = new Logger(
    CreateOrUpdateCommentFromWebhookUseCase.name,
  );

  constructor(
    @Inject("IFacebookCommentRepository")
    private readonly commentRepository: IFacebookCommentRepository,
  ) {}

  async execute(data: {
    commentId: string;
    postId: string;
    parentId?: string;
    channelId: string;
    fromId: string;
    fromName?: string;
    message?: string;
    createdTime: Date;
    postData?: any;
    rawPayload?: any;
  }): Promise<FacebookCommentEntity> {
    // Tìm comment theo commentId
    const existing = await this.commentRepository.findByCommentId(
      data.commentId,
    );

    if (existing) {
      // Cập nhật nếu đã tồn tại
      Object.assign(existing, {
        ...data,
        updatedAt: new Date(),
      });
      return await this.commentRepository.save(existing);
    }

    // Tạo mới nếu chưa tồn tại
    return await this.commentRepository.create(data);
  }
}

