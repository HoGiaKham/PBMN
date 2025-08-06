import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { AccountsModule } from "../accounts/accounts.module";
import { AccountChannel } from "../accounts/entities/account-channel.entity";
import { ChannelsModule } from "../channels/channels.module";
import { Channel } from "../channels/entities/channel.entity";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { FacebookConversationController } from "./facebook-conversation.controller";
import { FacebookController } from "./facebook.controller";
import { FacebookService } from "./facebook.service";
import { FacebookConversationService } from "./facebook-conversation.service";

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
    ChannelsModule
  ],
  controllers: [
    FacebookController,
    FacebookConversationController,
  ],
  providers: [
    FacebookService,
    FacebookConversationService,
  ],
})
export class FacebookModule { }
