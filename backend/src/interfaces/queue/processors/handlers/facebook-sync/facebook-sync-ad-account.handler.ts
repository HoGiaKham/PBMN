import { HttpService } from "@nestjs/axios";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { FacebookWebhookService } from "src/domains/facebook-domain/facebook-webhook/facebook-webhook.service";
import { JOBS } from "src/shared/value-objects/queue.constants";
import { SyncAdAccountJob } from "../../../interfaces/facebook-sync-jobs";
import { IJobHandler } from "../../../interfaces/job-handler.interface";

@Injectable()
export class FacebookSyncAdAccountHandler
  implements IJobHandler<SyncAdAccountJob>
{
  private readonly logger = new Logger(FacebookSyncAdAccountHandler.name);
  readonly key = JOBS.SYNC_AD_ACCOUNT;

  constructor(
    private readonly http: HttpService,
    private readonly facebookWebhookService: FacebookWebhookService,
  ) {}

  async handle(job: Job<SyncAdAccountJob>) {
    const { accountId, accessToken, adChannels } = job.data;

    try {
      // Use FacebookWebhookService to subscribe to ad accounts webhooks
      const result =
        await this.facebookWebhookService.subscribeAdAccountsFromJob(
          accountId,
          accessToken,
          adChannels,
        );

      if (result.success) {
        this.logger.log(
          `Successfully subscribed webhooks for ${result.adAccountIds.length} ad accounts`,
        );
      } else {
        this.logger.warn(`Partially subscribed webhooks: ${result.message}`);
      }

      // 6. Chuyển sang queue đồng bộ chiến dịch
      // await this.producer.enqueueSyncFbCampaigns({
      //   userId,
      //   accountId,
      //   channelId: channel.id,
      //   providerChannelId: facebookAdAccount.id,
      //   accessToken: accessToken,
      // });

      return {
        ok: true,
        accountId,
        webhookResult: result,
      };
    } catch (error) {
      this.logger.error(
        `Failed to subscribe ad accounts webhooks: ${error.message}`,
        error.stack,
      );

      return {
        ok: false,
        accountId,
        error: error.message,
      };
    }
  }
}
