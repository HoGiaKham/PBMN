import { HttpModule } from '@nestjs/axios';
import { BullModule, getQueueToken } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Queue, QueueEvents } from 'bullmq';
import { FACEBOOK_QUEUE_EVENTS, PREFIX_QUEUE, QUEUE_FACEBOOK_SYNC } from 'src/common/constants/queue.constants';
import { AccountAdChannel } from 'src/domains/channels/entities/account-ad-channel.entity';
import { AdChannel } from 'src/domains/channels/entities/ad-channel.entity';
import { AdCampaignInsightDaily } from 'src/domains/marketing/facebook-campaigns/entities/ad-campaign-insight-daily.entity';
import { AdCampaign } from 'src/domains/marketing/facebook-campaigns/entities/ad-campaigns.entity';
import { NotificationsModule } from 'src/domains/notifications/notifications.module';
import { WebsocketModule } from '../websocket/websocket.module';
import { FacebookQueueEventsBridge } from './bridges/facebook-queue-events.bridge';
import { FacebookSyncDispatcherProcessor } from './processors/facebook-sync-dispatcher.processor';
import { SyncFacebookAdAccountHandler } from './processors/handlers/sync-facebook-ad-account.handler';
import { SyncFacebookCampaignsHandler, } from './processors/handlers/sync-facebook-campaigns.handler';
import { FacebookSyncProducer } from './producers/facebook-sync.producer';
import { JobRegistry } from './registry/job-registry.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AdChannel, AccountAdChannel,
      AdCampaign, AdCampaignInsightDaily,
    ]),
    BullModule.forRoot({
      connection: { url: process.env.REDIS_URL },
      prefix: PREFIX_QUEUE,
    }),
    BullModule.registerQueue(
      {
        name: QUEUE_FACEBOOK_SYNC,
        defaultJobOptions: {
          // removeOnComplete: { count: 1000, age: 5 * 60 * 1000 },
          removeOnComplete: true,
          removeOnFail: { count: 1000, age: 7 * 24 * 60 * 60 * 1000 },
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
        },
        streams: { events: { maxLen: 1000 } },
      },
      // {
      //   name: QUEUE_REPORT,
      //   streams: { events: { maxLen: 1000 } },
      // },
    ),
    HttpModule,
    NotificationsModule,
    WebsocketModule,
  ],
  providers: [
    {
      provide: FACEBOOK_QUEUE_EVENTS,
      inject: [getQueueToken(QUEUE_FACEBOOK_SYNC)],
      useFactory: async (queue: Queue) => {
        const conn =
          (queue as any).opts?.connection ??
          (queue as any).client;
        const qe = new QueueEvents(QUEUE_FACEBOOK_SYNC, {
          connection: conn,
          prefix: PREFIX_QUEUE,
        });
        await qe.waitUntilReady();
        return qe;
      },
    }, 
    FacebookQueueEventsBridge,

    // Infrastructure
    JobRegistry,
    
    // Dispatchers
    FacebookSyncDispatcherProcessor,
    // ReportDispatcherProcessor,

    // Procedures
    FacebookSyncProducer,
    // handlers
    SyncFacebookAdAccountHandler,
    SyncFacebookCampaignsHandler,
  ],
  exports: [FacebookSyncProducer],
})
export class QueueModule {
  constructor(
    private readonly registry: JobRegistry,
    c: SyncFacebookAdAccountHandler,
    s: SyncFacebookCampaignsHandler,
  ) {
    // đăng ký handler ngay khi module khởi tạo
    this.registry.register(c);
    this.registry.register(s);
  }
}
