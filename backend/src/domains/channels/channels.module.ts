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
import { AccountAdChannel } from "./entities/account-ad-channel.entity";
import { AccountChannel } from "./entities/account-channel.entity";
import { AdChannelWorkflow } from "./entities/ad-channel-workflow.entity";
import { AdChannel } from "./entities/ad-channel.entity";
import { Channel } from "./entities/channel.entity";
import { ChannelSyncLogEntity } from "./entities/channel-sync-log.entity";
import { ChannelSyncLogRepository } from "./repositories/channel-sync-log.repository";
import { ChannelSyncLogRepositoryToken } from "./repositories/channel-sync-log.repository.interface";
import { ChannelSyncLogService } from "./channel-sync-log.service";
import { ChannelSyncLogController } from "./channel-sync-log.controller";
import { CleanupStalledSyncLogsService } from "src/domains/channels/cleanup-stalled-sync-logs.service";
import { User } from "../users/entities/user.entity";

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
    {
      provide: ChannelSyncLogRepositoryToken,
      useClass: ChannelSyncLogRepository,
    },
    CleanupStalledSyncLogsService,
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
  ],
})
export class ChannelsModule {}
