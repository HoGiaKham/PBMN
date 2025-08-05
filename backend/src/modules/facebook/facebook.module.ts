import { Module } from "@nestjs/common";
import { AccountsModule } from "../accounts/accounts.module";
import { HttpModule } from "@nestjs/axios";
import { FacebookController } from "./facebook.controller";
import { FacebookService } from "./facebook.service";
import { ChannelsModule } from "../channels/channels.module";

@Module({
  imports: [HttpModule, AccountsModule, ChannelsModule],
  controllers: [FacebookController],
  providers: [FacebookService],
})
export class FacebookModule { }
