import { Injectable, Logger } from "@nestjs/common";
import { GetChannelByIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-id.usecase";
import { DeleteCommentFromFacebookUseCase } from "src/domains/facebook-domain/facebook-comments/application/use-cases/delete-comment-from-facebook.usecase";
import { UpdateMessageByMessageIdUseCase } from "src/domains/message/application/use-cases/update-message-by-message-id.usecase";
import { User } from "src/domains/users/domain/entities/user.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { DeleteCommentDto } from "../dto/delete-comment.dto";

/**
 * Use case: Xóa comment
 * Flow:
 * 1. Validate channel access
 * 2. Xóa comment trên Facebook
 * 3. Update message entity (isDeleted = true)
 * 4. Emit socket events
 */
@Injectable()
export class DeleteCommentUseCase {
  private readonly logger = new Logger(DeleteCommentUseCase.name);

  constructor(
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
    private readonly deleteCommentFromFacebookUseCase: DeleteCommentFromFacebookUseCase,
    private readonly updateMessageByMessageIdUseCase: UpdateMessageByMessageIdUseCase,
  ) {}

  async execute(user: User, dto: DeleteCommentDto): Promise<HttpResult> {
    try {
      const { id: userId } = user;
      const { commentId, channelId } = dto;

      // 1. Validate channel access
      const channel = await this.getChannelByIdUseCase.execute(
        userId,
        channelId,
      );
      const accessToken = channel.accountChannels?.find(
        (ac) => ac.userId === userId,
      )?.accessToken;

      if (!accessToken) {
        return {
          success: false,
          message: "Không tìm thấy quyền truy cập cho channel này",
          errorCode: "UNAUTHORIZED",
          statusCode: 401,
        };
      }

      // 2. Xóa comment trên Facebook
      const result = await this.deleteCommentFromFacebookUseCase.execute({
        commentId,
        accessToken,
      });

      if (!result.success) {
        return {
          success: false,
          message: "Xóa comment thất bại",
          errorCode: "DELETE_COMMENT_FAILED",
          statusCode: 500,
        };
      }

      // 3. Update message entity (isDeleted = true, deletedBy = userId)
      try {
        await this.updateMessageByMessageIdUseCase.execute(commentId, {
          isDeleted: true,
          deletedBy: userId,
        });
        this.logger.debug(
          `Updated message entity isDeleted=true, deletedBy=${userId} for commentId: ${commentId}`,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to update message entity for commentId: ${commentId}`,
          error,
        );
        // Không throw error vì đã xóa thành công trên Facebook
      }

      return {
        success: true,
        message: "Xóa comment thành công",
        data: { commentId },
      };
    } catch (error) {
      this.logger.error(`Failed to delete comment: ${error.message}`, error);
      return {
        success: false,
        message: error.message || "Không thể xóa comment",
        errorCode: error.code || "DELETE_COMMENT_FAILED",
        statusCode: error.status || 500,
      };
    }
  }
}
