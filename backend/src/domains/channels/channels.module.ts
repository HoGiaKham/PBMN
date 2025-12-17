import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Workflow } from "../workflow/entities/workflow.entity";
import { ConversationTagsModule } from "../conversation-tags/conversation-tags.module";
import { QuickReplyTemplateModule } from "../quick-reply-template/quick-reply-template.module";
import { AdChannelWorkflowsController } from "./ad-channel-workflows.controller";
import { AdChannelWorkflowsService } from "./ad-channel-workflows.service";
import { AdChannelsController } from "./ad-channels.controller";
import { AdChannelsService } from "./ad-channels.service";
import { ChannelsController } from "./channels.controller";
import { ChannelsService } from "./channels.service";
import { AccountAdChannel } from "./domain/entities/account-ad-channel.entity";
import { AccountChannel } from "./domain/entities/account-channel.entity";
import { AdChannelWorkflow } from "./domain/entities/ad-channel-workflow.entity";
import { AdChannel } from "./domain/entities/ad-channel.entity";
import { Channel } from "./domain/entities/channel.entity";
import { ChannelSyncLogEntity } from "./domain/entities/channel-sync-log.entity";
import { ChannelSyncLogRepository } from "./domain/repositories/channel-sync-log.repository";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { ChannelSyncLogService } from "./channel-sync-log.service";
import { ChannelSyncLogController } from "./channel-sync-log.controller";
import { User } from "../users/entities/user.entity";
import { FindUserOwnerChannelUseCase } from "./application/use-cases/find-user-owner-channel.usecase";
import { GetChannelByIdUseCase } from "./application/use-cases/get-channel-by-id.usecase";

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
    ]),
    ConversationTagsModule,
    QuickReplyTemplateModule,
  ],
  providers: [
    ChannelsService,
    AdChannelsService,
    AdChannelWorkflowsService,
    ChannelSyncLogService,
    FindUserOwnerChannelUseCase,
    GetChannelByIdUseCase,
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
    ChannelsService,
    AdChannelsService,
    AdChannelWorkflowsService,
    ChannelSyncLogService,
    ChannelSyncLogRepositoryToken,
    FindUserOwnerChannelUseCase,
  ],
})
export class ChannelsModule {}
