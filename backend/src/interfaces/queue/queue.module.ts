import { HttpModule } from "@nestjs/axios";
import { BullModule, getQueueToken } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FlowProducer, Queue, QueueEvents } from "bullmq";
import {
  FACEBOOK_QUEUE_EVENTS,
  PREFIX_QUEUE,
  QUEUES,
} from "src/shared/value-objects/queue.constants";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { FacebookAdAccountsModule } from "src/domains/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookAutomationModule } from "src/domains/marketing/facebook-automation/facebook-automation.module";
import { AdCampaignInsightDaily } from "src/domains/marketing/facebook-campaigns/entities/ad-campaign-insight-daily.entity";
import { AdCampaign } from "src/domains/marketing/facebook-campaigns/entities/ad-campaigns.entity";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WorkflowModule } from "src/domains/workflow/workflow.module";
import { WorkflowScheduler } from "../scheduler/workflow.scheduler";
import { WebsocketModule } from "../websocket/websocket.module";
import { FacebookQueueEventsBridge } from "./bridges/facebook-queue-events.bridge";
import { QueueConfigs } from "./configs/queue.config";
import { FacebookSyncDispatcherProcessor } from "./processors/facebook-sync-dispatcher.processor";
import { SyncFacebookAdAccountHandler } from "./processors/handlers/sync-facebook/sync-facebook-ad-account.handler";
import { SyncFacebookCampaignsHandler } from "./processors/handlers/sync-facebook/sync-facebook-campaigns.handler";
import { WorkflowActionHandler } from "./processors/handlers/workflow/workflow-action.handler";
import { WorkflowAutomationHandler } from "./processors/handlers/workflow/workflow-automation.handler";
import { WorkflowFacebookHandler } from "./processors/handlers/workflow/workflow-facebook.handler";
import { WorkflowTreeHandler } from "./processors/handlers/workflow/workflow-tree.handler";
import { WorkflowValidateHandler } from "./processors/handlers/workflow/workflow-validate.handler";
import { WorkflowDispatcherProcessor } from "./processors/workflow-dispatcher.processor";
import { ProducersModule } from "./producers/producers.module";
import { JobRegistry } from "./registry/job-registry.service";
import { WorkflowLogsModule } from "src/domains/workflow-logs/workflow-logs.module";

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
    FacebookAdAccountsModule,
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
    WorkflowDispatcherProcessor,

    // Handlers
    SyncFacebookAdAccountHandler,
    SyncFacebookCampaignsHandler,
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
    syncAdAccountHandler: SyncFacebookAdAccountHandler,
    syncCampaignHandler: SyncFacebookCampaignsHandler,
    workflowAutomationHandler: WorkflowAutomationHandler,
    workflowTreeHandler: WorkflowTreeHandler,
    workflowFacebookHandler: WorkflowFacebookHandler,
    workflowActionHandler: WorkflowActionHandler,
    workflowValidateHandler: WorkflowValidateHandler,
  ) {
    this.registry.register(syncAdAccountHandler);
    this.registry.register(syncCampaignHandler);
    this.registry.register(workflowAutomationHandler);
    this.registry.register(workflowTreeHandler);
    this.registry.register(workflowFacebookHandler);
    this.registry.register(workflowActionHandler);
    this.registry.register(workflowValidateHandler);
  }
}
