import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';
import { JOBS, QUEUE_FACEBOOK_SYNC } from 'src/common/constants/queue.constants';
import { SyncAdAccountJob, SyncCampaignsJob } from '../interfaces/jobs';

@Injectable()
export class FacebookSyncProducer {
  private readonly logger = new Logger(FacebookSyncProducer.name);
  private readonly settings = {
    attempts: 3,
    backoff: { type: 'exponential', delay: 1000 },
  }

  constructor(@InjectQueue(QUEUE_FACEBOOK_SYNC) private readonly queue: Queue) { }

  enqueueConnectAdAccount(payload: SyncAdAccountJob) {
    this.logger.debug('[Producer] enqueueConnectAdAccount', `${JOBS.SYNC_AD_ACCOUNT}:${payload.userId}:${payload.accountId}:${payload.facebookAdAccount.id}`);
    return this.queue.add(JOBS.SYNC_AD_ACCOUNT, payload, {
      ...this.settings,
      jobId: `${JOBS.SYNC_AD_ACCOUNT}:user_${payload.userId}:account_${payload.accountId}:${payload.facebookAdAccount.id}`,
    });
  }

  enqueueSyncFbCampaigns(payload: SyncCampaignsJob) {
    this.logger.debug('[Producer] enqueueSyncFbCampaigns', `${JOBS.SYNC_CAMPAIGNS}:user_${payload.userId}:account_${payload.accountId}:${payload.providerChannelId}:campaigns`);
    return this.queue.add(JOBS.SYNC_CAMPAIGNS, payload, {
      ...this.settings,
      jobId: `${JOBS.SYNC_CAMPAIGNS}:user_${payload.userId}:account_${payload.accountId}:${payload.providerChannelId}:campaigns`,
    });
  }
}
