import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";

/**
 * Use case: Gửi conversion purchase event lên Facebook Conversion API
 * Chỉ xử lý việc lấy token và gửi sang Facebook
 */
@Injectable()
export class SendConversionPurchaseUseCase {
  private readonly logger = new Logger(SendConversionPurchaseUseCase.name);

  constructor(private readonly httpService: HttpService) {}

  /**
   * Execute use case: Gửi conversion purchase event lên Facebook Conversion API
   * @param accessToken - Facebook access token
   * @param pageId - Facebook page ID
   * @param psid - Facebook PSID (Page Scoped ID)
   * @param value - Giá trị đơn hàng
   * @returns Kết quả gửi conversion từ Facebook
   */
  async execute(
    accessToken: string,
    pageId: string,
    psid: string,
    value: number,
  ): Promise<{
    ok: boolean;
    result?: any;
    metadata?: any;
    error?: string;
  }> {
    try {
      this.logger.log(
        `Sending conversion purchase to Facebook: pageId=${pageId}, psid=${psid}, value=${value}`,
      );

      const fbResult = await this.callFacebookConversionAPI(
        accessToken,
        pageId,
        psid,
        value,
      );

      return {
        ok: true,
        result: fbResult.result,
        metadata: fbResult.metadata,
      };
    } catch (error: any) {
      this.logger.error(
        `Failed to send conversion purchase to Facebook: ${error.message}`,
        error.stack,
      );

      return {
        ok: false,
        error: error.message,
        metadata: {
          errorStack: error.stack,
        },
      };
    }
  }

  /**
   * Helper method để call Facebook Conversion API
   */
  private async callFacebookConversionAPI(
    accessToken: string,
    pageId: string,
    psid: string,
    value: number,
  ) {
    // Lấy pixelId từ dataset API
    const datasetUrl = `${FACEBOOK_GRAPH_API_URL}/me/dataset`;

    const datasetResponse = await this.httpService.axiosRef.get(datasetUrl, {
      params: {
        access_token: accessToken,
      },
      headers: {
        "Content-Type": "application/json",
      },
    });

    const datasets = datasetResponse.data?.data || [];
    if (datasets.length === 0) {
      throw new Error("No dataset found in response");
    }

    const pixelId = datasets[0].id;

    // Chuẩn bị payload cho Facebook Conversion API theo format mẫu
    const payload = {
      data: [
        {
          event_name: "Purchase",
          event_time: Math.floor(Date.now() / 1000),
          action_source: "business_messaging",
          messaging_channel: "messenger",
          user_data: {
            page_id: pageId,
            psid: psid,
          },
          custom_data: {
            currency: "VND",
            value: value,
          },
        },
      ],
      access_token: accessToken,
    };

    // Gọi Facebook Conversion API với retry 3 lần
    const url = `${FACEBOOK_GRAPH_API_URL}/${pixelId}/events`;
    const maxRetries = 3;
    const retryDelay = 1000; // 1 second

    let lastError: any;
    let data: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const response = await this.httpService.axiosRef.post(url, payload, {
          headers: {
            "Content-Type": "application/json",
          },
        });

        data = response.data;

        return {
          ok: true,
          result: data,
          metadata: {
            eventName: "Purchase",
            eventsReceived: data.events_received || 0,
            messages: data.messages || [],
            attempts: attempt,
          },
        };
      } catch (error: any) {
        lastError = error;

        if (attempt < maxRetries) {
          this.logger.warn(
            `Facebook Conversion API call failed (attempt ${attempt}/${maxRetries}): ${error.message}. Retrying in ${retryDelay}ms...`,
          );
          await new Promise((resolve) => setTimeout(resolve, retryDelay));
        } else {
          this.logger.error(
            `Facebook Conversion API call failed after ${maxRetries} attempts: ${error.message}`,
          );
        }
      }
    }

    // Nếu tất cả retry đều fail, throw error
    throw lastError;
  }
}
