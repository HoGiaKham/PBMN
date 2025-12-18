import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookWebhookController } from "./interface/controllers/facebook-webhook.controller";
import { FacebookWebhookService } from "./facebook-webhook.service";
import { SubscribeToWebhookUseCase } from "./application/use-cases/subscribe-to-webhook.usecase";
import { UnsubscribeFromWebhookUseCase } from "./application/use-cases/unsubscribe-from-webhook.usecase";
import { CheckWebhookStatusUseCase } from "./application/use-cases/check-webhook-status.usecase";
import { CheckAdWebhookStatusUseCase } from "./application/use-cases/check-ad-webhook-status.usecase";
import { SubscribeAdAccountsWebhookUseCase } from "./application/use-cases/subscribe-ad-accounts-webhook.usecase";
import { BatchSubscribePagesWebhookUseCase } from "./application/use-cases/batch-subscribe-pages-webhook.usecase";
import { BatchUnsubscribePagesWebhookUseCase } from "./application/use-cases/batch-unsubscribe-pages-webhook.usecase";
import { SubscribeAdAccountsFromJobUseCase } from "./application/use-cases/subscribe-ad-accounts-from-job.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([Channel, AccountChannel, AdChannel]),
    HttpModule,
    ChannelsModule,
    WebsocketModule,
  ],
  controllers: [FacebookWebhookController],
  providers: [
    FacebookWebhookService,
    SubscribeToWebhookUseCase,
    UnsubscribeFromWebhookUseCase,
    CheckWebhookStatusUseCase,
    CheckAdWebhookStatusUseCase,
    SubscribeAdAccountsWebhookUseCase,
    BatchSubscribePagesWebhookUseCase,
    BatchUnsubscribePagesWebhookUseCase,
    SubscribeAdAccountsFromJobUseCase,
  ],
  exports: [FacebookWebhookService],
})
export class FacebookWebhookModule {}
