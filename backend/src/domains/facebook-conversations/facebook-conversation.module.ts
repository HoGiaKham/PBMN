import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";
import { AccountsModule } from "../accounts/accounts.module";
import { ChannelsModule } from "../channels/channels.module";
import { FacebookConversationEntity } from "./entities/facebook-conversation.entity";
import { FacebookConversationController } from "./facebook-conversation.controller";
import { FacebookConversationService } from "./facebook-conversation.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([FacebookConversationEntity]),
    HttpModule,
    WebsocketModule,
    AccountsModule,
    ChannelsModule
  ],
  controllers: [
    FacebookConversationController,
  ],
  providers: [
    FacebookConversationService,
  ],
})
export class FacebookConversationModule { }
