import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";
import { AccountChannel } from "src/domains/channels/entities/account-channel.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { GroupChannelChatModule } from "src/domains/group-channel-chat/group-channel-chat.module";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { FacebookConversationEntity } from "../facebook-conversations/entities/facebook-conversation.entity";
import { FacebookWebhookModule } from "../facebook-webhook/facebook-webhook.module";
import { FacebookPagesController } from "./facebook-pages.controller";
import { FacebookPagesService } from "./facebook-pages.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AccountUser,
      AccountChannel,
      FacebookConversationEntity,
    ]),
    NotificationsModule,
    HttpModule,
    ProducersModule,
    GroupChannelChatModule,
    FacebookWebhookModule,
  ],
  controllers: [FacebookPagesController],
  providers: [FacebookPagesService],
  exports: [FacebookPagesService],
})
export class FacebookPagesModule {}
