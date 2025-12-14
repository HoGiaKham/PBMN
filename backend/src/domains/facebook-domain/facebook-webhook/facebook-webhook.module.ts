import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Channel } from "src/domains/channels/domain/entities/channel.entity";
import { AccountChannel } from "src/domains/channels/domain/entities/account-channel.entity";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { ChannelsModule } from "src/domains/channels/channels.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { FacebookWebhookController } from "./facebook-webhook.controller";
import { FacebookWebhookService } from "./facebook-webhook.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([Channel, AccountChannel, AdChannel]),
    HttpModule,
    ChannelsModule,
    WebsocketModule,
  ],
  controllers: [FacebookWebhookController],
  providers: [FacebookWebhookService],
  exports: [FacebookWebhookService],
})
export class FacebookWebhookModule {}
