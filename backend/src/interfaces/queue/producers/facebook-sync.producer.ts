import { InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Queue } from "bullmq";
import { JOBS, QUEUES } from "src/shared/value-objects/queue.constants";
import {
  SyncAccountJob,
  SyncAdAccountJob,
  SyncCampaignsJob,
} from "../interfaces/facebook-sync-jobs";

@Injectable()
export class FacebookSyncProducer {
  private readonly logger = new Logger(FacebookSyncProducer.name);

  constructor(
    @InjectQueue(QUEUES.FACEBOOK_SYNC) private readonly queue: Queue,
  ) {}

  enqueueConnectAccount(payload: SyncAccountJob) {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");

    const yy = now.getFullYear().toString().slice(-2);
    const mm = pad(now.getMonth() + 1);
    const dd = pad(now.getDate());
    const hh = pad(now.getHours());
    const mi = pad(now.getMinutes());
    const ss = pad(now.getSeconds());

    const timestamp = `${yy}${mm}${dd}:${hh}${mi}${ss}`;

    this.logger.debug(
      "[Producer] enqueueConnectAdAccount",
      `${JOBS.SYNC_ACCOUNT}:${payload.userId}:${payload.accountId}:${timestamp}`,
    );

    return this.queue.add(JOBS.SYNC_ACCOUNT, payload, {
      jobId: `${JOBS.SYNC_ACCOUNT}:user_${payload.userId}:account_${payload.accountId}:${timestamp}`,
    });
  }

  enqueueConnectAdAccount(payload: SyncAdAccountJob) {
    const now = new Date();
    const pad = (n: number) => n.toString().padStart(2, "0");

    const yy = now.getFullYear().toString().slice(-2);
    const mm = pad(now.getMonth() + 1);
    const dd = pad(now.getDate());
    const hh = pad(now.getHours());
    const mi = pad(now.getMinutes());
    const ss = pad(now.getSeconds());

    const timestamp = `${yy}${mm}${dd}:${hh}${mi}${ss}`;

    this.logger.debug(
      "[Producer] enqueueConnectAdAccount",
      `${JOBS.SYNC_AD_ACCOUNT}:${payload.userId}:${payload.accountId}:${timestamp}`,
    );

    return this.queue.add(JOBS.SYNC_AD_ACCOUNT, payload, {
      jobId: `${JOBS.SYNC_AD_ACCOUNT}:user_${payload.userId}:account_${payload.accountId}:${timestamp}`,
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
