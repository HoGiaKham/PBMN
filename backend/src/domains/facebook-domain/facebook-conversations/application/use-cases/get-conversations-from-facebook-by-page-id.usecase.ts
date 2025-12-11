import { HttpService } from "@nestjs/axios";
import { Injectable } from "@nestjs/common";
import { throwFacebookException } from "src/common/exceptions";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";

/**
 * Use case: Lấy conversation từ Facebook API theo pageId và psid
 * Dùng để tìm Facebook conversation ID khi tạo conversation mới
 * Metadata được set trực tiếp vào object được truyền vào (by reference)
 */
@Injectable()
export class GetConversationsFromFacebookByPageIdUseCase {
  constructor(private readonly httpService: HttpService) {}

  async execute(payload: {
    accessToken: string;
    mid: string;
    metadata?: Record<string, any>;
  }): Promise<any> {
    const maxRetries = 10;
    const retryDelay = 3000; // 3 seconds

    // Khởi tạo metadata nếu chưa có
    const metadata = payload.metadata || {};
    if (!metadata.getConversationRetries) {
      metadata.getConversationRetries = [];
    }

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const attemptStartTime = Date.now();
      try {
        const { accessToken, mid } = payload;

        const { data: messageData } = await this.httpService.axiosRef.get(
          `${FACEBOOK_GRAPH_API_URL}/${mid}`,
          {
            params: {
              access_token: accessToken,
              fields: "thread_id",
            },
            headers: { "Cache-Control": "no-store" },
          },
        );

        if (!messageData.thread_id) {
          metadata.getConversationRetries.push({
            attempt,
            success: false,
            reason: "no_thread_id",
            duration: Date.now() - attemptStartTime,
          });
          return null;
        }

        const { data } = await this.httpService.axiosRef.get(
          `${FACEBOOK_GRAPH_API_URL}/${messageData.thread_id}`,
          {
            params: {
              access_token: accessToken,
              fields:
                "id,snippet,unread_count,updated_time,participants,senders",
            },
            headers: { "Cache-Control": "no-store" },
          },
        );

        // Track successful attempt
        metadata.getConversationRetries.push({
          attempt,
          success: true,
          duration: Date.now() - attemptStartTime,
        });

        return data;
      } catch (error) {
        const attemptDuration = Date.now() - attemptStartTime;
        const errorInfo = {
          attempt,
          success: false,
          error: error.message || "Unknown error",
          duration: attemptDuration,
        };

        metadata.getConversationRetries.push(errorInfo);

        if (attempt === maxRetries) {
          // Track final failure
          metadata.getConversationFailure = {
            totalAttempts: maxRetries,
            finalError: error.message || "Unknown error",
            totalDuration: metadata.getConversationRetries.reduce(
              (sum: number, retry: any) => sum + (retry.duration || 0),
              0,
            ),
          };
          // Attach metadata vào error object để có thể truy cập trong catch block
          if (error && typeof error === "object") {
            Object.assign(error, { metadata });
          }
          throwFacebookException(
            error,
            "Không thể lấy thông tin conversation từ Facebook",
          );
        } else {
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
        }
      }
    }
  }
}
