import { HttpModule } from "@nestjs/axios";
import { BullModule, getQueueToken } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FlowProducer, Queue, QueueEvents } from "bullmq";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { FacebookAdAccountsModule } from "src/domains/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookAutomationModule } from "src/domains/marketing/facebook-automation/facebook-automation.module";
import { AdCampaignInsightDaily } from "src/domains/marketing/facebook-campaigns/entities/ad-campaign-insight-daily.entity";
import { AdCampaign } from "src/domains/marketing/facebook-campaigns/entities/ad-campaigns.entity";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WorkflowLogsModule } from "src/domains/workflow-logs/workflow-logs.module";
import { WorkflowModule } from "src/domains/workflow/workflow.module";
import {
  FACEBOOK_QUEUE_EVENTS,
  PREFIX_QUEUE,
  QUEUES,
} from "src/shared/value-objects/queue.constants";
import { WorkflowScheduler } from "../scheduler/workflow.scheduler";
import { WebsocketModule } from "../websocket/websocket.module";
import { FacebookQueueEventsBridge } from "./bridges/facebook-queue-events.bridge";
import { QueueConfigs } from "./configs/queue.config";
import { FacebookSyncDispatcherProcessor } from "./processors/facebook-sync-dispatcher.processor";
import { FacebookSyncAdAccountHandler } from "./processors/handlers/facebook-sync/facebook-sync-ad-account.handler";
import { FacebookSyncCampaignsHandler } from "./processors/handlers/facebook-sync/facebook-sync-campaigns.handler";
import { WorkflowActionHandler } from "./processors/handlers/workflow/workflow-action.handler";
import { WorkflowAutomationHandler } from "./processors/handlers/workflow/workflow-automation.handler";
import { WorkflowFacebookHandler } from "./processors/handlers/workflow/workflow-facebook.handler";
import { WorkflowTreeHandler } from "./processors/handlers/workflow/workflow-tree.handler";
import { WorkflowValidateHandler } from "./processors/handlers/workflow/workflow-validate.handler";
import { WorkflowDispatcherProcessor } from "./processors/workflow-dispatcher.processor";
import { ProducersModule } from "./producers/producers.module";
import { JobRegistry } from "./registry/job-registry.service";
import { FacebookDispatcherProcessor } from "./processors/facebook-dispatcher.processor";
import { FacebookAdCreatorHandler } from "./processors/handlers/facebook/facebook-ad-creator.handler";
import { FacebookVideosModule } from "src/domains/marketing/facebook-videos/facebook-videos.module";
import { FacebookAdsCreatorModule } from "src/domains/marketing/facebook-ads-creator/facebook-ads-creator.module";
import { FacebookCampaignsModule } from "src/domains/marketing/facebook-campaigns/facebook-campaigns.module";
import { FacebookAdsetsModule } from "src/domains/marketing/facebook-adsets/facebook-adsets.module";
import { FacebookAdsModule } from "src/domains/marketing/facebook-ads/facebook-ads.module";
import { FacebookImagesModule } from "src/domains/marketing/facebook-images/facebook-images.module";
import { FacebookAdBatchCreatorHandler } from "./processors/handlers/facebook/facebook-ad-bactch-creator.handler";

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
    WorkflowModule, // Module quản lý workflow automation
    WorkflowLogsModule, // Module ghi lịch sử workflow automation
    ChannelsModule, // Module quản lý tài khoản (pages & ads)
    FacebookAutomationModule,
    FacebookAdAccountsModule, // Module quản lý tài khoản quảng cáo
    FacebookVideosModule, // Module quản lý video Facebook
    FacebookImagesModule, // Module quản lý hình ảnh Facebook
    FacebookCampaignsModule,
    FacebookAdsetsModule,
    FacebookAdsModule,
    FacebookAdsCreatorModule, // Module tạo quảng cáo (ghi batch logs)
    WebsocketModule,
    ProducersModule,
  ],
  providers: [
    {
      provide: FlowProducer,
      useFactory: () => {
        return new FlowProducer({
          connection: {
            url: process.env.REDIS_URL,
          },
          prefix: PREFIX_QUEUE,
        });
      },
    },
    {
      provide: FACEBOOK_QUEUE_EVENTS,
      inject: [getQueueToken(QUEUES.FACEBOOK_SYNC)],
      useFactory: async (queue: Queue) => {
        const conn = (queue as any).opts?.connection ?? (queue as any).client;
        const qe = new QueueEvents(QUEUES.FACEBOOK_SYNC, {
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
    FacebookDispatcherProcessor,
    WorkflowDispatcherProcessor,

    // Facebook Sync Handlers
    FacebookSyncAdAccountHandler,
    FacebookSyncCampaignsHandler,
    // Facebook Handlers
    FacebookAdCreatorHandler,
    FacebookAdBatchCreatorHandler,
    // Workflow Handlers
    WorkflowAutomationHandler,
    WorkflowTreeHandler,
    WorkflowValidateHandler,
    WorkflowFacebookHandler,
    WorkflowActionHandler,

    // Scheduler
    WorkflowScheduler,
  ],
  exports: [FlowProducer],
})
export class QueueModule {
  constructor(
    private readonly registry: JobRegistry,
    syncAdAccountHandler: FacebookSyncAdAccountHandler,
    syncCampaignHandler: FacebookSyncCampaignsHandler,
    facebookAdCreatorHandler: FacebookAdCreatorHandler,
    facebookAdBatchCreatorHandler: FacebookAdBatchCreatorHandler,
    workflowAutomationHandler: WorkflowAutomationHandler,
    workflowTreeHandler: WorkflowTreeHandler,
    workflowFacebookHandler: WorkflowFacebookHandler,
    workflowActionHandler: WorkflowActionHandler,
    workflowValidateHandler: WorkflowValidateHandler,
  ) {
    this.registry.register(syncAdAccountHandler);
    this.registry.register(syncCampaignHandler);
    this.registry.register(facebookAdCreatorHandler);
    this.registry.register(facebookAdBatchCreatorHandler);
    this.registry.register(workflowAutomationHandler);
    this.registry.register(workflowTreeHandler);
    this.registry.register(workflowFacebookHandler);
    this.registry.register(workflowActionHandler);
    this.registry.register(workflowValidateHandler);
  }
}
