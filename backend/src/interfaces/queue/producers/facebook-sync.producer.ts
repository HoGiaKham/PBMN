import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import {
  SyncAdAccountJob,
  SyncCampaignsJob,
} from "../interfaces/facebook-sync-jobs";

@Injectable()
export class FacebookSyncProducer {
  private readonly logger = new Logger(FacebookSyncProducer.name);

  constructor(
    @InjectQueue(QUEUES.FACEBOOK_SYNC) private readonly queue: Queue,
  ) {}

  enqueueConnectAdAccount(payload: SyncAdAccountJob) {
    this.logger.debug(
      "[Producer] enqueueConnectAdAccount",
      `${JOBS.SYNC_AD_ACCOUNT}:${payload.userId}:${payload.accountId}:${payload.facebookAdAccount.id}`,
    );
    return this.queue.add(JOBS.SYNC_AD_ACCOUNT, payload, {
      jobId: `${JOBS.SYNC_AD_ACCOUNT}:user_${payload.userId}:account_${payload.accountId}:${payload.facebookAdAccount.id}`,
    });
  }

  enqueueSyncFbCampaigns(payload: SyncCampaignsJob) {
    this.logger.debug(
      "[Producer] enqueueSyncFbCampaigns",
      `${JOBS.SYNC_CAMPAIGNS}:user_${payload.userId}:account_${payload.accountId}:${payload.providerChannelId}:campaigns`,
    );
    return this.queue.add(JOBS.SYNC_CAMPAIGNS, payload, {
      jobId: `${JOBS.SYNC_CAMPAIGNS}:user_${payload.userId}:account_${payload.accountId}:${payload.providerChannelId}:campaigns`,
    });
  }
}
