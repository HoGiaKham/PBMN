import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import { throwFacebookException } from "src/common/exceptions";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { CreateCommentToFacebookDto } from "../dto/create-comment-to-facebook.dto";

/**
 * Use case: Tạo comment trên Facebook post
 * ⚠️ Method này CHỈ gửi lên Facebook, KHÔNG lưu vào database
 * Database sẽ được xử lý bởi webhook khi Facebook gửi event về
 *
 * @returns { id: string } - Facebook comment ID
 */
@Injectable()
export class CreateCommentToFacebookUseCase {
  private readonly logger = new Logger(CreateCommentToFacebookUseCase.name);

  constructor(private readonly httpService: HttpService) {}

  async execute(
    dto: CreateCommentToFacebookDto,
  ): Promise<{ id: string }> {
    const { postId, message, parentId, accessToken } = dto;

    try {
      // Endpoint: POST /{post-id}/comments
      const url = `${FACEBOOK_GRAPH_API_URL}/${postId}/comments`;

      const payload: any = {
        message,
        access_token: accessToken,
      };

      // Nếu là reply comment, thêm parent_id
      if (parentId) {
        payload.parent_id = parentId;
      }

      this.logger.debug(`Creating comment on post ${postId}`, {
        postId,
        parentId,
        messageLength: message.length,
      });

      const response = await firstValueFrom(
        this.httpService.post(url, payload, {
          headers: {
            "Content-Type": "application/json",
          },
        }),
      );

      const commentId = response.data.id;

      this.logger.log(`Comment created successfully: ${commentId}`);

      return { id: commentId };
    } catch (error) {
      this.logger.error(
        `Failed to create comment on post ${postId}`,
        error?.response?.data || error,
      );
      throwFacebookException(error, "Không thể tạo comment trên Facebook");
    }
  }
}

