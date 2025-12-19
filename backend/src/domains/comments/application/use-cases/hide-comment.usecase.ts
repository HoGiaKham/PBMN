import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import { GetChannelByIdUseCase } from "src/domains/channels/application/use-cases/get-channel-by-id.usecase";
import { throwFacebookException } from "src/common/exceptions";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { HideCommentDto } from "../dto/hide-comment.dto";
import { User } from "src/domains/users/domain/entities/user.entity";
import { HttpResult } from "src/shared/dtos/http-result.dto";
import { UpdateMessageByMessageIdUseCase } from "src/domains/message/application/use-cases/update-message-by-message-id.usecase";

/**
 * Use case: Hide/Unhide comment trên Facebook
 * Endpoint: POST /{comment-id} với is_hidden parameter
 * Flow:
 * 1. Validate channel access
 * 2. Hide/Unhide comment trên Facebook
 * 3. Update message entity (isHide = true/false)
 */
@Injectable()
export class HideCommentUseCase {
  private readonly logger = new Logger(HideCommentUseCase.name);

  constructor(
    private readonly httpService: HttpService,
    private readonly getChannelByIdUseCase: GetChannelByIdUseCase,
    private readonly updateMessageByMessageIdUseCase: UpdateMessageByMessageIdUseCase,
  ) {}

  async execute(user: User, dto: HideCommentDto): Promise<HttpResult> {
    try {
      const { id: userId } = user;
      const { commentId, channelId, isHidden } = dto;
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

      // Endpoint: POST /{comment-id}
      const url = `${FACEBOOK_GRAPH_API_URL}/${commentId}`;

      const response = await firstValueFrom(
        this.httpService.post(
          url,
          {
            is_hidden: isHidden,
          },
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
        // Update message entity (isHide = true/false)
        try {
          await this.updateMessageByMessageIdUseCase.execute(commentId, {
            isHide: isHidden,
          });
        } catch {
          // Không throw error vì đã hide/unhide thành công trên Facebook
        }
      }

      return {
        success: true,
        message: `Comment đã được ${isHidden ? "ẩn" : "hiện"} thành công`,
        data: { commentId, isHidden },
      };
    } catch (error) {
      throwFacebookException(
        error,
        `Không thể ${dto.isHidden ? "ẩn" : "hiện"} comment trên Facebook`,
      );
    }
  }
}
