import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { FACEBOOK_GRAPH_API_URL } from "src/shared/value-objects/facebook.constants";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { SyncAdAccountJob } from "../../../interfaces/facebook-sync-jobs";
import { IJobHandler } from "../../../interfaces/job-handler.interface";

@Injectable()
export class FacebookSyncAdAccountHandler
  implements IJobHandler<SyncAdAccountJob>
{
  private readonly logger = new Logger(FacebookSyncAdAccountHandler.name);
  readonly key = JOBS.SYNC_AD_ACCOUNT;
  constructor(private readonly http: HttpService) {}

  async handle(job: Job<SyncAdAccountJob>) {
    const { accountId, accessToken, adChannels } = job.data;

    // await job.updateProgress({
    //   userId,
    //   notification: {
    //     type: NotificationType.SYSTEM,
    //     status: NotificationStatus.SUCCESS,
    //     title: `Kết nối tài khoản quảng cáo thành công`,
    //     content: `Hệ thống đã lưu tài khoản ${adChannels.name}.`,
    //   } as NotificationPayload,
    //   step: "saved-channel",
    // });
    const adAccountSubscribedFields: string[] = [
      "adaccount",
      "adcampaign",
      "adset",
      "ad",
      "ad_recommendations",
      "ads_async_creation_request",
      "creative_fatigue",
      "in_process_ad_objects",
      "product_set_issue",
      "with_issues_ad_objects",
    ];

    const subscribedFieldsParam = adAccountSubscribedFields.join(",");

    const chunkSize = 50;
    const results: any[] = [];
    const adAccountIds = adChannels.map((a: any) => a.id);
    for (let i = 0; i < adAccountIds.length; i += chunkSize) {
      const chunk = adAccountIds.slice(i, i + chunkSize);

      const batchPayload = chunk.map((id) => ({
        method: "POST",
        relative_url: `${id}/subscribed_apps?subscribed_fields=${subscribedFieldsParam}`,
      }));

      try {
        const { data } = await this.http.axiosRef.post(
          FACEBOOK_GRAPH_API_URL,
          { batch: batchPayload },
          { params: { access_token: accessToken } },
        );

        results.push(...data);

        this.logger.log(
          `[FacebookWebhook] Subscribed batch ${i / chunkSize + 1}, size=${chunk.length}`,
        );
      } catch (err) {
        this.logger.error(
          `[FacebookWebhook] Error subscribing batch: ${err.message}`,
          err.stack,
        );
      }
    }
    console.log(results);
    // 6. Chuyển sang queue đồng bộ chiến dịch
    // await this.producer.enqueueSyncFbCampaigns({
    //   userId,
    //   accountId,
    //   channelId: channel.id,
    //   providerChannelId: facebookAdAccount.id,
    //   accessToken: accessToken,
    // });

    return { ok: true, accountId };
  }
}
