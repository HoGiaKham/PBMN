import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import { GetChannelByIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-id.usecase";
import { throwFacebookException } from "src/common/exceptions";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { LikeCommentDto } from "../dto/like-comment.dto";
import { User } from "src/domains/users/domain/entities/user.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";

/**
 * Use case: Like comment trên Facebook
 * Endpoint: POST /{comment-id}/likes
 */
@Injectable()
export class LikeCommentUseCase {
  private readonly logger = new Logger(LikeCommentUseCase.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
  ) {}

  async execute(user: User, dto: LikeCommentDto): Promise<HttpResult> {
    try {
      const { id: userId } = user;
      const { commentId, channelId } = dto;

      // Validate channel access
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

      // Endpoint: POST /{comment-id}/likes
      const url = `${FACEBOOK_GRAPH_API_URL}/${commentId}/likes`;

      this.logger.debug(`Liking comment ${commentId}`);

      const response = await firstValueFrom(
        this.httpService.post(
          url,
          {},
          {
            params: {
              access_token: accessToken,
            },
          },
        ),
      );

      // Facebook API trả về { success: true } hoặc chỉ có data
      const success =
        response.data?.success === true || response.status === 200;

      if (success) {
        this.logger.log(`Comment liked successfully: ${commentId}`);
      }

      return {
        success: true,
        message: "Like comment thành công",
        data: { commentId },
      };
    } catch (error) {
      this.logger.error(`Failed to like comment ${dto.commentId}`, error);
      throwFacebookException(error, "Không thể like comment trên Facebook");
    }
  }
}
