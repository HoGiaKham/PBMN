import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Workflow } from "../workflow/entities/workflow.entity";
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

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AdChannel,
      AccountChannel,
      AccountAdChannel,
      AdChannelWorkflow,
      Workflow,
    ]),
  ],
  providers: [ChannelsService, AdChannelsService, AdChannelWorkflowsService],
  controllers: [
    ChannelsController,
    AdChannelsController,
    AdChannelWorkflowsController,
  ],
  exports: [ChannelsService, AdChannelsService, AdChannelWorkflowsService],
})
export class ChannelsModule {}
