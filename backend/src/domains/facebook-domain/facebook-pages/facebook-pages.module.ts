import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { ChannelSyncLogEntity } from "src/domains/channels/domain/entities/channel-sync-log.entity";
import { ChannelSyncLogRepository } from "src/domains/channels/domain/repositories/channel-sync-log.repository";
import { ChannelSyncLogRepositoryToken } from "src/shared/tokens/di.tokens";
import { GroupChannelChatModule } from "src/domains/group-channel-chat/group-channel-chat.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { ConversationEntity } from "src/domains/conversation/domain/entities/conversation.entity";
import { FacebookWebhookModule } from "../facebook-webhook/facebook-webhook.module";
import { FacebookPagesController } from "./interface/controllers/facebook-pages.controller";
import { GetPagesUseCase } from "./application/use-cases/get-pages.usecase";
import { ConnectPagesUseCase } from "./application/use-cases/connect-pages.usecase";
import { DisconnectPagesUseCase } from "./application/use-cases/disconnect-pages.usecase";
import { UpdateSyncStatusUseCase } from "./application/use-cases/update-sync-status.usecase";
import { UpdateWebhookStatusUseCase } from "./application/use-cases/update-webhook-status.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AccountUser,
      AccountChannel,
      ChannelSyncLogEntity,
      ConversationEntity,
    ]),
    WebsocketModule,
    HttpModule,
    ProducersModule,
    GroupChannelChatModule,
    FacebookWebhookModule,
  ],
  controllers: [FacebookPagesController],
  providers: [
    GetPagesUseCase,
    ConnectPagesUseCase,
    DisconnectPagesUseCase,
    UpdateSyncStatusUseCase,
    UpdateWebhookStatusUseCase,
    {
      provide: ChannelSyncLogRepositoryToken,
      useClass: ChannelSyncLogRepository,
    },
  ],
  exports: [
    UpdateSyncStatusUseCase,
    UpdateWebhookStatusUseCase,
  ],
})
export class FacebookPagesModule {}
