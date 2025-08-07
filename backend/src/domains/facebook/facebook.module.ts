import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { AccountsModule } from "../accounts/accounts.module";
import { AccountChannel } from "../accounts/entities/account-channel.entity";
import { ChannelsModule } from "../channels/channels.module";
import { Channel } from "../channels/entities/channel.entity";
import { FacebookConversationModule } from "../facebook-conversations/facebook-conversation.module";
import { FacebookController } from "./facebook.controller";
import { FacebookService } from "./facebook.service";
import { FacebookConversationEntity } from "../facebook-conversations/entities/facebook-conversation.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AccountChannel,
      FacebookConversationEntity,
    ]),
    HttpModule,
    WebsocketModule,
    AccountsModule,
    ChannelsModule,
    FacebookConversationModule,
  ],
  controllers: [FacebookController],
  providers: [FacebookService],
})
export class FacebookModule { }
