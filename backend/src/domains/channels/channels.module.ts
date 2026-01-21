import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Workflow } from "../workflow/domain/entities/workflow.entity";
import { ConversationTagsModule } from "../conversation-tags/conversation-tags.module";
import { QuickReplyTemplateModule } from "../quick-reply-template/quick-reply-template.module";
import { AdChannelWorkflowsController } from "./interface/controllers/ad-channel-workflows.controller";
import { AdChannelsController } from "./interface/controllers/ad-channels.controller";
import { ChannelsController } from "./interface/controllers/channels.controller";
import { AccountAdChannel } from "./domain/entities/account-ad-channel.entity";
import { AccountChannel } from "./domain/entities/account-channel.entity";
import { AdChannelWorkflow } from "./domain/entities/ad-channel-workflow.entity";
import { AdChannel } from "./domain/entities/ad-channel.entity";
import { Channel } from "./domain/entities/channel.entity";
import { ChannelSyncLogEntity } from "./domain/entities/channel-sync-log.entity";
import { ChannelSyncLogRepository } from "./domain/repositories/channel-sync-log.repository";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { ChannelSyncLogController } from "./interface/controllers/channel-sync-log.controller";
import { User } from "../users/domain/entities/user.entity";
import { FindUserOwnerChannelUseCase } from "./application/use-cases/find-user-owner-channel.usecase";
import { GetChannelByIdUseCase } from "./application/use-cases/get-channel-by-id.usecase";
import { GetAllAdChannelsUseCase } from "./application/use-cases/get-all-ad-channels.usecase";
import { GetAllAdChannelsWithoutUserFilterUseCase } from "./application/use-cases/get-all-ad-channels-without-user-filter.usecase";
import { GetAdChannelByIdUseCase } from "./application/use-cases/get-ad-channel-by-id.usecase";
import { CreateOrUpdateAdChannelsUseCase } from "./application/use-cases/create-or-update-ad-channels.usecase";
import { UpdateAdChannelWebhookStatusUseCase } from "./application/use-cases/update-ad-channel-webhook-status.usecase";
import { GetAdChannelsForAutomationUseCase } from "./application/use-cases/get-ad-channels-for-automation.usecase";
import { UpdateAccountAdChannelRolesUseCase } from "./application/use-cases/update-account-ad-channel-roles.usecase";
import { GetSyncLogsByChannelIdUseCase } from "./application/use-cases/get-sync-logs-by-channel-id.usecase";
import { GetSyncLogsByAccountIdUseCase } from "./application/use-cases/get-sync-logs-by-account-id.usecase";
import { GetLatestSyncLogUseCase } from "./application/use-cases/get-latest-sync-log.usecase";
import { GetSyncStatisticsUseCase } from "./application/use-cases/get-sync-statistics.usecase";
import { GetRetryableUrlsUseCase } from "./application/use-cases/get-retryable-urls.usecase";
import { AnalyzeSyncErrorsUseCase } from "./application/use-cases/analyze-sync-errors.usecase";
import { GetWorkflowsForAdChannelUseCase } from "./application/use-cases/get-workflows-for-ad-channel.usecase";
import { AddWorkflowToAdChannelUseCase } from "./application/use-cases/add-workflow-to-ad-channel.usecase";
import { RemoveWorkflowFromAdChannelUseCase } from "./application/use-cases/remove-workflow-from-ad-channel.usecase";
import { GetAllChannelsUseCase } from "./application/use-cases/get-all-channels.usecase";
import { GetChannelByProviderIdUseCase } from "./application/use-cases/get-channel-by-provider-id.usecase";
import { GetAllowedChannelsUseCase } from "./application/use-cases/get-allowed-channels.usecase";
import { CreateOrUpdateChannelsUseCase } from "./application/use-cases/create-or-update-channels.usecase";
import { UpdateChannelWebhookStatusUseCase } from "./application/use-cases/update-channel-webhook-status.usecase";
import { GetAccessTokenForUserChannelUseCase } from "./application/use-cases/get-access-token-for-user-channel.usecase";
import { GetChannelSettingsUseCase } from "./application/use-cases/get-channel-settings.usecase";
import { UpdateAccountChannelRolesUseCase } from "./application/use-cases/update-account-channel-roles.usecase";
import { ToggleBlockUserUseCase } from "./application/use-cases/toggle-block-user.usecase";
import { HttpModule } from "@nestjs/axios";
import { ConversationEntity } from "../conversation/domain/entities/conversation.entity";
import { GetChannelConnectedUsersUseCase } from "./application/use-cases/get-channel-connected-users.usecase";
import { TransferChannelOwnerUseCase } from "./application/use-cases/transfer-channel-owner.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AdChannel,
      AccountChannel,
      AccountAdChannel,
      AdChannelWorkflow,
      Workflow,
      ChannelSyncLogEntity,
      User,
      ConversationEntity,
    ]),
    ConversationTagsModule,
    QuickReplyTemplateModule,
    HttpModule,
  ],
  providers: [
    FindUserOwnerChannelUseCase,
    GetChannelByIdUseCase,
    GetAllAdChannelsUseCase,
    GetAllAdChannelsWithoutUserFilterUseCase,
    GetAdChannelByIdUseCase,
    CreateOrUpdateAdChannelsUseCase,
    UpdateAdChannelWebhookStatusUseCase,
    GetAdChannelsForAutomationUseCase,
    UpdateAccountAdChannelRolesUseCase,
    GetSyncLogsByChannelIdUseCase,
    GetSyncLogsByAccountIdUseCase,
    GetLatestSyncLogUseCase,
    GetSyncStatisticsUseCase,
    GetRetryableUrlsUseCase,
    AnalyzeSyncErrorsUseCase,
    GetWorkflowsForAdChannelUseCase,
    AddWorkflowToAdChannelUseCase,
    RemoveWorkflowFromAdChannelUseCase,
    GetAllChannelsUseCase,
    GetChannelByProviderIdUseCase,
    GetAllowedChannelsUseCase,
    CreateOrUpdateChannelsUseCase,
    UpdateChannelWebhookStatusUseCase,
    GetAccessTokenForUserChannelUseCase,
    GetChannelSettingsUseCase,
    UpdateAccountChannelRolesUseCase,
    ToggleBlockUserUseCase,
    GetChannelConnectedUsersUseCase,
    TransferChannelOwnerUseCase,
    {
      provide: ChannelSyncLogRepositoryToken,
      useClass: ChannelSyncLogRepository,
    },
  ],
  controllers: [
    ChannelsController,
    AdChannelsController,
    AdChannelWorkflowsController,
    ChannelSyncLogController,
  ],
  exports: [
    ChannelSyncLogRepositoryToken,
    FindUserOwnerChannelUseCase,
    GetAllAdChannelsUseCase,
    GetAllAdChannelsWithoutUserFilterUseCase,
    GetAdChannelByIdUseCase,
    CreateOrUpdateAdChannelsUseCase,
    UpdateAdChannelWebhookStatusUseCase,
    GetAdChannelsForAutomationUseCase,
    UpdateAccountAdChannelRolesUseCase,
    GetSyncLogsByChannelIdUseCase,
    GetSyncLogsByAccountIdUseCase,
    GetLatestSyncLogUseCase,
    GetSyncStatisticsUseCase,
    GetRetryableUrlsUseCase,
    AnalyzeSyncErrorsUseCase,
    GetWorkflowsForAdChannelUseCase,
    AddWorkflowToAdChannelUseCase,
    RemoveWorkflowFromAdChannelUseCase,
    GetAllChannelsUseCase,
    GetChannelByIdUseCase,
    GetChannelByProviderIdUseCase,
    GetAllowedChannelsUseCase,
    CreateOrUpdateChannelsUseCase,
    UpdateChannelWebhookStatusUseCase,
    GetAccessTokenForUserChannelUseCase,
    GetChannelSettingsUseCase,
    UpdateAccountChannelRolesUseCase,
    GetChannelConnectedUsersUseCase,
    TransferChannelOwnerUseCase,
  ],
})
export class ChannelsModule {}