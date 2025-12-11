import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { throwFacebookException } from "src/common/exceptions";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";

/**
 * Use case: Lấy thông tin đầy đủ của message từ Facebook API
 * Sử dụng để lấy attachment details sau khi gửi
 */
@Injectable()
export class GetMessageFromFacebookUseCase {
  private readonly logger = new Logger(GetMessageFromFacebookUseCase.name);

  constructor(private readonly httpService: HttpService) {}

  async execute(messageId: string, accessToken: string): Promise<any> {
    const maxRetries = 10;
    const retryDelay = 3000; // 3 seconds

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const params: Record<string, string | number | string[] | undefined> = {
          access_token: accessToken,
          // Lấy đầy đủ thông tin message từ Facebook
          // - from: thông tin người gửi (id, name) - QUAN TRỌNG cho senderName
          // - to: thông tin người nhận
          // - message: nội dung text
          // - created_time: timestamp tạo message
          // - sticker: sticker nếu có
          // - attachments: files, images, videos, audio
          fields:
            "id,from,to,message,created_time,sticker,attachments,thread_id",
        };

        const { data } = await this.httpService.axiosRef.get<any>(
          `${FACEBOOK_GRAPH_API_URL}/${messageId}`,
          {
            params,
            headers: { "Cache-Control": "no-store" },
          },
        );

        return data;
      } catch (error) {
        if (attempt === maxRetries) {
          throwFacebookException(
            error,
            "Không thể lấy thông tin tin nhắn từ Facebook",
          );
        } else {
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
        }
      }
    }
  }
}

