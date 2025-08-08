import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { AccountsModule } from "../accounts/accounts.module";
import { FacebookController } from "./facebook.controller";
import { FacebookService } from "./facebook.service";

@Module({
  imports: [
    HttpModule,
    AccountsModule,
  ],
  controllers: [FacebookController],
  providers: [FacebookService],
})
export class FacebookModule { }
