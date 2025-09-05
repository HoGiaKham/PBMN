import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { AccountUser } from "../accounts/entities/account-user.entity";
import { AccountAdChannel } from "../channels/entities/account-ad-channel.entity";
import { AdChannel } from "../channels/entities/ad-channel.entity";
import { FacebookAdAccountsController } from "./facebook-ad-accounts.controller";
import { FacebookAdAccountsService } from "./facebook-ad-accounts.service";

@Module({
  imports: [
    TypeOrmModule.forFeature([AdChannel, AccountAdChannel, AccountUser]),
    HttpModule,
    ProducersModule,
  ],
  controllers: [FacebookAdAccountsController],
  providers: [FacebookAdAccountsService],
  exports: [FacebookAdAccountsService],
})
export class FacebookAdAccountsModule {}
