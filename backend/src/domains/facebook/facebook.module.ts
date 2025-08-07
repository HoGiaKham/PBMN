import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { AccountsModule } from "../accounts/accounts.module";
import { AccountChannel } from "../accounts/entities/account-channel.entity";
import { ChannelsModule } from "../channels/channels.module";
import { Channel } from "../channels/entities/channel.entity";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { FacebookMessageEntity } from './entities/facebook-message.entity';
import { FacebookConversationController } from "./facebook-conversation.controller";
import { FacebookConversationService } from "./facebook-conversation.service";
import { FacebookMessageController } from "./facebook-message.controller";
import { FacebookMessageService } from "./facebook-message.service";
import { FacebookController } from "./facebook.controller";
import { FacebookService } from "./facebook.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Channel,
      AccountChannel,
      FacebookConversationEntity,
      FacebookMessageEntity,
    ]),
    HttpModule,
    WebsocketModule,
    AccountsModule,
    ChannelsModule
  ],
  controllers: [
    FacebookController,
    FacebookConversationController,
    FacebookMessageController,
  ],
  providers: [
    FacebookService,
    FacebookConversationService,
    FacebookMessageService,
  ],
})
export class FacebookModule { }
