import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { firstValueFrom } from "rxjs";
import { throwFacebookException } from "src/common/exceptions";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { DeleteCommentFromFacebookDto } from "../dto/delete-comment-from-facebook.dto";

/**
 * Use case: Xóa comment trên Facebook
 * ⚠️ Method này CHỈ xóa trên Facebook, KHÔNG xóa trong database
 * Database sẽ được xử lý bởi webhook khi Facebook gửi event về
 *
 * @returns { success: boolean } - Kết quả xóa comment
 */
@Injectable()
export class DeleteCommentFromFacebookUseCase {
  private readonly logger = new Logger(
    DeleteCommentFromFacebookUseCase.name,
  );

  constructor(private readonly httpService: HttpService) { }

  async execute(
    dto: DeleteCommentFromFacebookDto,
  ): Promise<{ success: boolean }> {
    const { commentId, accessToken } = dto;

    try {
      // Endpoint: DELETE /{comment-id}
      const url = `${FACEBOOK_GRAPH_API_URL}/${commentId}`;

      const response = await firstValueFrom(
        this.httpService.delete(url, {
          params: {
            access_token: accessToken,
          },
        }),
      );

      // Facebook trả về { success: true } khi xóa thành công
      const success = response.data.success === true;

      return { success };
    } catch (error) {
      throwFacebookException(error, "Không thể xóa comment trên Facebook");
    }
  }
}

