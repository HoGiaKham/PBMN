import { HttpModule } from "@nestjs/axios";
import { BullModule, getQueueToken } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Queue, QueueEvents } from "bullmq";
import {
  FACEBOOK_QUEUE_EVENTS,
  PREFIX_QUEUE,
  QUEUE_FACEBOOK_SYNC,
} from "src/common/constants/queue.constants";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { FacebookAdAccountsModule } from "src/domains/facebook-ad-accounts/facebook-ad-accounts.module";
import { AdCampaignInsightDaily } from "src/domains/marketing/facebook-campaigns/entities/ad-campaign-insight-daily.entity";
import { AdCampaign } from "src/domains/marketing/facebook-campaigns/entities/ad-campaigns.entity";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WorkflowScheduler } from "../scheduler/workflow.scheduler";
import { WebsocketModule } from "../websocket/websocket.module";
import { FacebookQueueEventsBridge } from "./bridges/facebook-queue-events.bridge";
import { QueueConfigs } from "./configs/queue.config";
import { FacebookSyncDispatcherProcessor } from "./processors/facebook-sync-dispatcher.processor";
import { SyncFacebookAdAccountHandler } from "./processors/handlers/sync-facebook-ad-account.handler";
import { SyncFacebookCampaignsHandler } from "./processors/handlers/sync-facebook-campaigns.handler";
import { WorkflowHandler } from "./processors/handlers/workflow.handler";
import { WorkflowDispatcherProcessor } from "./processors/workflow-dispatcher.processor";
import { ProducersModule } from "./producers/producers.module";
import { JobRegistry } from "./registry/job-registry.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AdChannel,
      AccountAdChannel,
      AdCampaign,
      AdCampaignInsightDaily,
    ]),
    BullModule.forRoot({
      connection: { url: process.env.REDIS_URL },
      prefix: PREFIX_QUEUE,
    }),
    BullModule.registerQueue(...QueueConfigs),
    HttpModule,
    NotificationsModule,
    FacebookAdAccountsModule,
    WebsocketModule,
    ProducersModule,
  ],
  providers: [
    {
      provide: FACEBOOK_QUEUE_EVENTS,
      inject: [getQueueToken(QUEUE_FACEBOOK_SYNC)],
      useFactory: async (queue: Queue) => {
        const conn = (queue as any).opts?.connection ?? (queue as any).client;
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
    WorkflowDispatcherProcessor,

    // Handlers
    SyncFacebookAdAccountHandler,
    SyncFacebookCampaignsHandler,
    WorkflowHandler,

    // Scheduler
    WorkflowScheduler,
  ],
})
export class QueueModule {
  constructor(
    private readonly registry: JobRegistry,
    c: SyncFacebookAdAccountHandler,
    s: SyncFacebookCampaignsHandler,
    w: WorkflowHandler,
  ) {
    this.registry.register(c);
    this.registry.register(s);
    this.registry.register(w);
  }
}
