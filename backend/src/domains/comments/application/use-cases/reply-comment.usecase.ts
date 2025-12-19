import { Injectable, Logger } from "@nestjs/common";
import { GetChannelByIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-id.usecase";
import { CreateCommentToFacebookUseCase } from "src/domains/facebook-domain/facebook-comments/application/use-cases/create-comment-to-facebook.usecase";
import { User } from "src/domains/users/domain/entities/user.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { ReplyCommentDto } from "../dto/reply-comment.dto";

/**
 * Use case: Reply comment
 * Flow:
 * 1. Validate channel access
 * 2. Gửi reply comment lên Facebook (sử dụng parentId)
 * 3. Emit socket events
 */
@Injectable()
export class ReplyCommentUseCase {
  private readonly logger = new Logger(ReplyCommentUseCase.name);

  constructor(
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
    private readonly createCommentToFacebookUseCase: CreateCommentToFacebookUseCase,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(user: User, dto: ReplyCommentDto): Promise<HttpResult> {
    try {
      const { id: userId } = user;
      const { commentId, message, channelId, postId } = dto;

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

      // 2. Gửi reply comment lên Facebook (parentId = commentId)
      if (!postId) {
        return {
          success: false,
          message: "PostId là bắt buộc để reply comment",
          errorCode: "VALIDATION_ERROR",
          statusCode: 400,
        };
      }

      const fbResponse = await this.createCommentToFacebookUseCase.execute({
        postId,
        message,
        parentId: commentId, // Parent comment ID
        accessToken,
      });

      // 3. Emit socket events
      const roomId = `channel:${channelId}`;
      this.notificationGateway.sendToGroup(
        roomId,
        `channel:${channelId}:new_comment`,
        {
          commentId: fbResponse.id,
          postId,
          message,
          parentId: commentId,
          channelId,
        },
      );

      return {
        success: true,
        message: "Reply comment thành công",
        data: { commentId: fbResponse.id },
      };
    } catch (error) {
      this.logger.error(`Failed to reply comment: ${error.message}`, error);
      return {
        success: false,
        message: error.message || "Không thể reply comment",
        errorCode: error.code || "REPLY_COMMENT_FAILED",
        statusCode: error.status || 500,
      };
    }
  }
}
