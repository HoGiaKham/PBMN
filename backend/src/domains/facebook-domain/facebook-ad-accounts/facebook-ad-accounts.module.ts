import { HttpModule } from "@nestjs/axios";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { ProducersModule } from "src/interfaces/queue/producers/producers.module";
import { FacebookAdAccountsController } from "./interface/controllers/facebook-ad-accounts.controller";
import { FacebookAdAccountsService } from "./facebook-ad-accounts.service";
import { AdChannel } from "src/domains/channels/domain/entities/ad-channel.entity";
import { AccountAdChannel } from "src/domains/channels/domain/entities/account-ad-channel.entity";
import { AccountUser } from "src/domains/accounts/domain/entities/account-user.entity";
import { GetAdAccountsUseCase } from "./application/use-cases/get-ad-accounts.usecase";
import { ConnectAdAccountsUseCase } from "./application/use-cases/connect-ad-accounts.usecase";
import { DisconnectAdAccountsUseCase } from "./application/use-cases/disconnect-ad-accounts.usecase";
import { GetAccessTokenByIdUseCase } from "./application/use-cases/get-access-token-by-id.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([AdChannel, AccountAdChannel, AccountUser]),
    HttpModule,
    ProducersModule,
  ],
  controllers: [FacebookAdAccountsController],
  providers: [
    FacebookAdAccountsService,
    GetAdAccountsUseCase,
    ConnectAdAccountsUseCase,
    DisconnectAdAccountsUseCase,
    GetAccessTokenByIdUseCase,
  ],
  exports: [FacebookAdAccountsService, GetAccessTokenByIdUseCase],
})
export class FacebookAdAccountsModule {}
