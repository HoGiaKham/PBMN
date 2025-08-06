import { Module } from "@nestjs/common";
import { AccountsModule } from "../accounts/accounts.module";
import { HttpModule } from "@nestjs/axios";
import { FacebookController } from "./facebook.controller";
import { FacebookService } from "./facebook.service";
import { ChannelsModule } from "../channels/channels.module";
import { WebsocketModule } from "src/interfaces/websocket/websocket.module";

@Module({
  imports: [
    HttpModule,
    WebsocketModule,
    AccountsModule,
    ChannelsModule
  ],
  controllers: [FacebookController],
  providers: [FacebookService],
})
export class FacebookModule { }
