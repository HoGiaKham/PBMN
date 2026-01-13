import { HttpModule } from "@nestjs/axios";
import { BullModule, getQueueToken } from "@nestjs/bullmq";
import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { FlowProducer, Queue } from "bullmq";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { CustomersModule } from "src/domains/customers/customers.module";
import { FacebookAdAccountsModule } from "src/domains/facebook-domain/facebook-ad-accounts/facebook-ad-accounts.module";
import { FacebookAdsCreatorModule } from "src/domains/facebook-domain/facebook-ads-creator/facebook-ads-creator.module";
import { FacebookAdsModule } from "src/domains/facebook-domain/facebook-ads/facebook-ads.module";
import { FacebookAdsetsModule } from "src/domains/facebook-domain/facebook-adsets/facebook-adsets.module";
import { AdCampaignInsightDaily } from "src/domains/facebook-domain/facebook-campaigns/entities/ad-campaign-insight-daily.entity";
import { AdCampaign } from "src/domains/facebook-domain/facebook-campaigns/entities/ad-campaigns.entity";
import { FacebookCampaignsModule } from "src/domains/facebook-domain/facebook-campaigns/facebook-campaigns.module";
import { FacebookConversationModule } from "src/domains/facebook-domain/facebook-conversations/facebook-conversation.module";
import { FacebookImagesModule } from "src/domains/facebook-domain/facebook-images/facebook-images.module";
import { FacebookPagesModule } from "src/domains/facebook-domain/facebook-pages/facebook-pages.module";
import { FacebookVideosModule } from "src/domains/facebook-domain/facebook-videos/facebook-videos.module";
import { FacebookWebhookModule } from "src/domains/facebook-domain/facebook-webhook/facebook-webhook.module";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { OrderEntity } from "src/domains/orders/domain/entities/order.entity";
import { ReportAdSpend } from "src/domains/report/domain/entities/report-ad-spend.entity";
import { TelesalesFlowAssignmentModule } from "src/domains/telesale-flow/telesales-flow-assignment.module";
import { TelesalesTaskEntity } from "src/domains/telesales/domain/entities/telesales-task.entity";
import { TelesalesModule } from "src/domains/telesales/telesales.module";
import { OrdersModule } from "src/domains/orders/orders.module";
import { UserGroupMemberEntity } from "src/domains/user-groups/domain/entities/user-group-member.entity";
import { User } from "src/domains/users/domain/entities/user.entity";
import { UsersModule } from "src/domains/users/users.module";
import { WebhookModule } from "src/domains/webhook/webhook.module";
import { WorkflowLogsModule } from "src/domains/workflow-logs/workflow-logs.module";
import { WorkflowModule } from "src/domains/workflow/workflow.module";
import {
  MAIN_QUEUE_CONNECTION,
  PREFIX_QUEUE,
  QUEUES,
} from "src/shared/value-objects/queue.constants";
import { WorkflowScheduler } from "../scheduler/workflow.scheduler";
import { WebsocketModule } from "../websocket/websocket.module";
import { QueueConfigs } from "./configs/queue.config";
import { FacebookDispatcherProcessor } from "./processors/facebook-dispatcher.processor";
import { FacebookSyncDispatcherProcessor } from "./processors/facebook-sync-dispatcher.processor";
import { FacebookSyncAccountHandler } from "./processors/handlers/facebook-sync/facebook-sync-account.handler";
import { FacebookSyncAdAccountHandler } from "./processors/handlers/facebook-sync/facebook-sync-ad-account.handler";
import { FacebookSyncCampaignsHandler } from "./processors/handlers/facebook-sync/facebook-sync-campaigns.handler";
import { FacebookSyncPageHandler } from "./processors/handlers/facebook-sync/facebook-sync-page.handler";
import { FacebookAdBatchCreatorHandler } from "./processors/handlers/facebook/facebook-ad-bactch-creator.handler";
import { FacebookAdCreatorHandler } from "./processors/handlers/facebook/facebook-ad-creator.handler";
import { ReportAutomationHandler } from "./processors/handlers/report/report-automation.handler";
import { TelesaleScheduledActionHandler } from "./processors/handlers/telesale/telesale-scheduled-action.handler";
import { TelesaleTaskConversionOrderHandler } from "./processors/handlers/telesale/telesale-task-conversion-order.handler";
import { TelesaleTaskUpdateByOrderHandler } from "./processors/handlers/telesale/telesale-task-update-by-order.handler";
import { TelesaleTaskHandler } from "./processors/handlers/telesale/telesale-task.handler";
import { WorkflowActionProcessorHandler } from "./processors/handlers/workflow/workflow-action-processor.handler";
import { WorkflowActionHandler } from "./processors/handlers/workflow/workflow-action.handler";
import { WorkflowActionsModule } from "./processors/handlers/workflow/workflow-actions/workflow-actions.module";
import { WorkflowAutomationHandler } from "./processors/handlers/workflow/workflow-automation.handler";
import { WorkflowFacebookHandler } from "./processors/handlers/workflow/workflow-facebook.handler";
import { WorkflowTreeHandler } from "./processors/handlers/workflow/workflow-tree.handler";
import { WorkflowValidateHandler } from "./processors/handlers/workflow/workflow-validate.handler";
import { NotificationByPermissionHandler } from "./processors/handlers/notification/notification-by-permission.handler";
import { NotificationDispatcherProcessor } from "./processors/notification-dispatcher.processor";
import { ReportDispatcherProcessor } from "./processors/report-dispatcher.processor";
import { TelesaleDispatcherProcessor } from "./processors/telesale-dispatcher.processor";
import { WorkflowDispatcherProcessor } from "./processors/workflow-dispatcher.processor";
import { ProducersModule } from "./producers/producers.module";
import { JobRegistry } from "./registry/job-registry.service";
import { BlacklistModule } from "src/domains/blacklist/blacklist.module";
import { AccountingVatInvoiceLogHandler } from "./processors/handlers/accouting/accounting-vat-invoice-log.handler";
import { AccountingDispatcherProcessor } from "./processors/accounting-dispatcher.processor";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AdChannel,
      AccountAdChannel,
      AdCampaign,
      AdCampaignInsightDaily,
      ReportAdSpend,
      UserGroupMemberEntity,
      TelesalesTaskEntity,
      OrderEntity,
      User,
    ]),
    BullModule.forRootAsync(MAIN_QUEUE_CONNECTION, {
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        return {
          connection: {
            host: config.get("REDIS_QUEUE_MAIN_HOST"),
            port: config.get<number>("REDIS_QUEUE_MAIN_PORT"),
            password: config.get("REDIS_QUEUE_MAIN_PASSWORD"),
            configKey: MAIN_QUEUE_CONNECTION,
          },
          prefix: PREFIX_QUEUE,
        };
      },
    }),
    BullModule.registerQueue(...QueueConfigs),
    HttpModule,
    NotificationsModule,
    WorkflowActionsModule,
    WorkflowModule, // Module quản lý workflow automation
    WorkflowLogsModule, // Module ghi lịch sử workflow automation
    ChannelsModule, // Module quản lý tài khoản (pages & ads)
    FacebookAdAccountsModule, // Module quản lý tài khoản quảng cáo
    FacebookVideosModule, // Module quản lý video Facebook
    FacebookImagesModule, // Module quản lý hình ảnh Facebook
    FacebookCampaignsModule,
    FacebookAdsetsModule,
    FacebookAdsModule,
    FacebookAdsCreatorModule, // Module tạo quảng cáo (ghi batch logs)
    FacebookConversationModule,
    FacebookPagesModule, // Module quản lý Facebook pages
    FacebookWebhookModule,
    WebhookModule,
    WebsocketModule,
    ProducersModule,
    TelesalesModule,
    TelesalesFlowAssignmentModule,
    OrdersModule,
    UsersModule,
    CustomersModule,
    BlacklistModule,
  ],
  providers: [
    {
      provide: FlowProducer,
      inject: [getQueueToken(QUEUES.FACEBOOK_SYNC)],
      useFactory: (queue: Queue) => {
        const conn = (queue as any).opts?.connection ?? (queue as any).client;
        return new FlowProducer({
          connection: conn,
          prefix: PREFIX_QUEUE,
        });
      },
    },
    // {
    //   provide: FACEBOOK_QUEUE_EVENTS,
    //   inject: [getQueueToken(QUEUES.FACEBOOK_SYNC)],
    //   useFactory: async (queue: Queue) => {
    //     const conn = (queue as any).opts?.connection ?? (queue as any).client;
    //     const qe = new QueueEvents(QUEUES.FACEBOOK_SYNC, {
    //       connection: conn,
    //       prefix: PREFIX_QUEUE,
    //     });
    //     await qe.waitUntilReady();
    //     return qe;
    //   },
    // },

    // FacebookQueueEventsBridge,

    // Infrastructure
    JobRegistry,

    // Dispatchers
    FacebookSyncDispatcherProcessor,
    FacebookDispatcherProcessor,
    WorkflowDispatcherProcessor,
    ReportDispatcherProcessor,
    TelesaleDispatcherProcessor,
    NotificationDispatcherProcessor,
    AccountingDispatcherProcessor,

    // Facebook Sync Handlers
    FacebookSyncAccountHandler,
    FacebookSyncAdAccountHandler,
    FacebookSyncPageHandler,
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
    WorkflowActionProcessorHandler,

    // Accounting Handlers
    AccountingVatInvoiceLogHandler,

    // Report Handlers
    ReportAutomationHandler,

    // Telesale Handlers
    TelesaleTaskHandler,
    TelesaleScheduledActionHandler,
    TelesaleTaskUpdateByOrderHandler,
    TelesaleTaskConversionOrderHandler,

    // Notification Handlers
    NotificationByPermissionHandler,

    // Scheduler
    WorkflowScheduler,
  ],
  exports: [FlowProducer],
})
export class QueueModule {
  constructor(
    private readonly registry: JobRegistry,
    facebookSyncAccountHandler: FacebookSyncAccountHandler,
    facebookSyncAdAccountHandler: FacebookSyncAdAccountHandler,
    facebookSyncPageHandler: FacebookSyncPageHandler,
    facebookSyncCampaignHandler: FacebookSyncCampaignsHandler,
    facebookAdCreatorHandler: FacebookAdCreatorHandler,
    facebookAdBatchCreatorHandler: FacebookAdBatchCreatorHandler,
    workflowAutomationHandler: WorkflowAutomationHandler,
    workflowTreeHandler: WorkflowTreeHandler,
    workflowFacebookHandler: WorkflowFacebookHandler,
    workflowValidateHandler: WorkflowValidateHandler,
    workflowActionHandler: WorkflowActionHandler,
    workflowActionProcessorHandler: WorkflowActionProcessorHandler,
    reportAutomationHandler: ReportAutomationHandler,
    telesaleTaskHandler: TelesaleTaskHandler,
    telesaleScheduledActionHandler: TelesaleScheduledActionHandler,
    telesaleTaskUpdateByOrderHandler: TelesaleTaskUpdateByOrderHandler,
    telesaleTaskConversionOrderHandler: TelesaleTaskConversionOrderHandler,
    notificationByPermissionHandler: NotificationByPermissionHandler,
    accountingVatInvoiceLogHandler: AccountingVatInvoiceLogHandler,
  ) {
    this.registry.register(facebookSyncAccountHandler);
    this.registry.register(facebookSyncAdAccountHandler);
    this.registry.register(facebookSyncPageHandler);
    this.registry.register(facebookSyncCampaignHandler);
    this.registry.register(facebookAdCreatorHandler);
    this.registry.register(facebookAdBatchCreatorHandler);
    this.registry.register(workflowAutomationHandler);
    this.registry.register(workflowTreeHandler);
    this.registry.register(workflowFacebookHandler);
    this.registry.register(workflowActionHandler);
    this.registry.register(workflowValidateHandler);
    this.registry.register(workflowActionProcessorHandler);
    this.registry.register(reportAutomationHandler);
    this.registry.register(telesaleTaskHandler);
    this.registry.register(telesaleScheduledActionHandler);
    this.registry.register(telesaleTaskUpdateByOrderHandler);
    this.registry.register(telesaleTaskConversionOrderHandler);
    this.registry.register(notificationByPermissionHandler);
    this.registry.register(accountingVatInvoiceLogHandler);
  }
}
