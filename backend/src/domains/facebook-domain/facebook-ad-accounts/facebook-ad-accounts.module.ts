import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { FacebookAdAccountsController } from "./facebook-ad-accounts.controller";
import { FacebookAdAccountsService } from "./facebook-ad-accounts.service";
import { AdChannel } from "src/domains/channels/entities/ad-channel.entity";
import { AccountAdChannel } from "src/domains/channels/entities/account-ad-channel.entity";
import { AccountUser } from "src/domains/accounts/entities/account-user.entity";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      AdChannel,
      AccountAdChannel,
      AccountUser,
    ]),
    HttpModule,
    ProducersModule,
  ],
  controllers: [FacebookAdAccountsController],
  providers: [FacebookAdAccountsService],
  exports: [FacebookAdAccountsService],
})
export class FacebookAdAccountsModule {}
