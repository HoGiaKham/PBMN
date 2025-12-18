import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { FacebookController } from "./interface/controllers/facebook.controller";
import { NotificationsModule } from "src/domains/notifications/notifications.module";
import { AccountsModule } from "src/domains/accounts/accounts.module";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { ConnectFacebookAccountUseCase } from "./application/use-cases/connect-facebook-account.usecase";

@Module({
  imports: [HttpModule, AccountsModule, NotificationsModule, ProducersModule],
  controllers: [FacebookController],
  providers: [ConnectFacebookAccountUseCase],
})
export class FacebookModule {}
