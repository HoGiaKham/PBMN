import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AccountChannel } from "src/domains/channels/entities/account-channel.entity";
import { Channel } from "src/domains/channels/entities/channel.entity";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { FacebookConversationEntity } from "../facebook-conversations/entities/facebook-conversation.entity";
import { FacebookPagesController } from "./facebook-pages.controller";
import { FacebookPagesService } from "./facebook-pages.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AccountChannel,
      FacebookConversationEntity,
    ]),
    NotificationsModule,
    HttpModule,
  ],
  controllers: [FacebookPagesController],
  providers: [FacebookPagesService],
})
export class FacebookPagesModule {}
