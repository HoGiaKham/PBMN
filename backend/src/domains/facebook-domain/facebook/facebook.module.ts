import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FacebookController } from "./facebook.controller";
import { FacebookService } from "./facebook.service";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { AccountsModule } from "src/domains/accounts/accounts.module";

@Module({
  imports: [HttpModule, AccountsModule, NotificationsModule],
  controllers: [FacebookController],
  providers: [FacebookService],
})
export class FacebookModule {}
