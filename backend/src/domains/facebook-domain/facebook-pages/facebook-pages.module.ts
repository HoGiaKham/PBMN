import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";
import { AccountChannel } from "src/domains/channels/entities/account-channel.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { ChannelSyncLogEntity } from "src/domains/channels/entities/channel-sync-log.entity";
import { ChannelSyncLogRepository } from "src/domains/channels/repositories/channel-sync-log.repository";
import { ChannelSyncLogRepositoryToken } from "src/domains/channels/repositories/channel-sync-log.repository.interface";
import { GroupChannelChatModule } from "src/domains/group-channel-chat/group-channel-chat.module";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { ConversationEntity } from "src/domains/conversation/entities/conversation.entity";
import { FacebookWebhookModule } from "../facebook-webhook/facebook-webhook.module";
import { FacebookPagesController } from "./facebook-pages.controller";
import { FacebookPagesService } from "./facebook-pages.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AccountUser,
      AccountChannel,
      ChannelSyncLogEntity,
      ConversationEntity,
    ]),
    NotificationsModule,
    WebsocketModule,
    HttpModule,
    ProducersModule,
    GroupChannelChatModule,
    FacebookWebhookModule,
  ],
  controllers: [FacebookPagesController],
  providers: [
    FacebookPagesService,
    {
      provide: ChannelSyncLogRepositoryToken,
      useClass: ChannelSyncLogRepository,
    },
  ],
  exports: [FacebookPagesService],
})
export class FacebookPagesModule {}
