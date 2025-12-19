import { Injectable, Logger } from "@nestjs/common";
import { GetChannelByIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-id.usecase";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { CreateCommentToFacebookUseCase } from "src/domains/facebook-domain/facebook-comments/application/use-cases/create-comment-to-facebook.usecase";
import { User } from "src/domains/users/domain/entities/user.entity";
import { NotificationGateway } from "src/interfaces/websocket/gateways/notification.gateway";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { SendCommentDto } from "../dto/send-comment.dto";

/**
 * Use case: Gửi comment
 * Flow:
 * 1. Validate channel access
 * 2. Gửi comment lên Facebook
 * 3. Emit socket events
 */
@Injectable()
export class SendCommentUseCase {
  private readonly logger = new Logger(SendCommentUseCase.name);

  constructor(
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
    private readonly createCommentToFacebookUseCase: CreateCommentToFacebookUseCase,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async execute(user: User, dto: SendCommentDto): Promise<HttpResult> {
    try {
      const { id: userId } = user;
      const { postId, message, channelId, parentId } = dto;

      // 1. Xác thực user có quyền truy cập channel
      const channel: Channel = await this.getChannelByIdUseCase.execute(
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
          details: { channelId },
          timestamp: new Date().toISOString(),
        };
      }

      // 2. Gửi comment lên Facebook
      const fbResponse = await this.createCommentToFacebookUseCase.execute({
        postId,
        message,
        parentId,
        accessToken,
      });

      // 3. Emit socket events để clients nhận real-time update
      const roomId = `channel:${channelId}`;
      this.notificationGateway.sendToGroup(
        roomId,
        `channel:${channelId}:new_comment`,
        {
          commentId: fbResponse.id,
          postId,
          message,
          parentId,
          channelId,
        },
      );

      return {
        success: true,
        message: "Gửi comment thành công",
        data: { commentId: fbResponse.id },
      };
    } catch (error) {
      this.logger.error(`Failed to send comment: ${error.message}`, error);
      return {
        success: false,
        message: error.message || "Không thể gửi comment",
        errorCode: error.code || "SEND_COMMENT_FAILED",
        statusCode: error.status || 500,
        details: error.response?.error || undefined,
        timestamp: new Date().toISOString(),
      };
    }
  }
}
