import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { FacebookConversionPurchaseJob } from "src/interfaces/queue/interfaces/facebook-jobs";
import { IJobHandler } from "src/interfaces/queue/interfaces/job-handler.interface";
import { JOBS } from "src/shared/value-objects/queue.constants";

@Injectable()
export class FacebookConversionPurchaseHandler implements IJobHandler<FacebookConversionPurchaseJob> {
  private readonly logger = new Logger(FacebookConversionPurchaseHandler.name);

  readonly key = JOBS.FACEBOOK_CONVERSION_PURCHASE;

  constructor(private readonly httpService: HttpService) {}

  /**
   * Job handler để gửi conversion purchase events lên Facebook Conversion API
   */
  async handle(job: Job<FacebookConversionPurchaseJob>) {
    const {
      accessToken,
      businessPhoneNumberId,
      userData,
      customData,
    } = job.data;

    try {
      this.logger.debug(`Processing Facebook Conversion Purchase job`);

      // Lấy pixelId từ dataset API
      const datasetUrl = `${FACEBOOK_GRAPH_API_URL}/${businessPhoneNumberId}/messages`;
      this.logger.debug(`Fetching dataset from: ${datasetUrl}`);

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
      this.logger.debug(`Using pixelId: ${pixelId} from first dataset`);

      // Chuẩn bị payload cho Facebook Conversion API theo format mẫu
      const payload = {
        data: [
          {
            event_name: "Purchase",
            event_time: Math.floor(Date.now() / 1000),
            action_source: "business_messaging",
            messaging_channel: "messenger",
            ...(userData && { user_data: userData }),
            ...(customData && { custom_data: customData }),
          },
        ],
        access_token: accessToken,
      };

      // Gọi Facebook Conversion API với retry 3 lần
      const url = `${FACEBOOK_GRAPH_API_URL}/${pixelId}/events`;
      const maxRetries = 3;
      const retryDelay = 1000; // 1 second

      this.logger.debug(`Calling Facebook Conversion API: ${url}`);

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

          this.logger.log(
            `Facebook Conversion Purchase event sent successfully - Events Received: ${data.events_received || 0}, Attempt: ${attempt}/${maxRetries}`,
          );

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
    } catch (error: any) {
      this.logger.error(
        `Failed to send Facebook Conversion Purchase event: ${error.message}`,
        error.stack,
      );

      return {
        ok: false,
        error: error.message,
        metadata: {
          eventName: "Purchase",
          errorDetails: error.response?.data || error.message,
        },
      };
    }
  }

}

