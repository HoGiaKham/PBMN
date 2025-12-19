import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CommonModule } from "src/common/common.module";
import { AccountAdChannel } from "../channels/domain/entities/account-ad-channel.entity";
import { AccountChannel } from "../channels/domain/entities/account-channel.entity";
import { AccountsController } from "./interface/controllers/accounts.controller";
import { AccountUser } from "./domain/entities/account-user.entity";
import { Account } from "./domain/entities/account.entity";
import { GetAllAccountsUseCase } from "./application/use-cases/get-all-accounts.usecase";
import { GetAccountsWithAdChannelsByUserUseCase } from "./application/use-cases/get-accounts-with-ad-channels-by-user.usecase";
import { CreateOrUpdateAccountUseCase } from "./application/use-cases/create-or-update-account.usecase";
import { LogoutAccountUseCase } from "./application/use-cases/logout-account.usecase";

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Account,
      AccountUser,
      AccountAdChannel,
      AccountChannel,
    ]),
    CommonModule,
    HttpModule,
  ],
  providers: [
    GetAllAccountsUseCase,
    GetAccountsWithAdChannelsByUserUseCase,
    CreateOrUpdateAccountUseCase,
    LogoutAccountUseCase,
  ],
  controllers: [AccountsController],
  exports: [
    GetAllAccountsUseCase,
    GetAccountsWithAdChannelsByUserUseCase,
    CreateOrUpdateAccountUseCase,
    LogoutAccountUseCase,
  ],
})
export class AccountsModule {}
