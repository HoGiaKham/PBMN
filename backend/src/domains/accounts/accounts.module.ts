import { Module } from "@nestjs/common";
import { HttpModule } from "@nestjs/axios";
import { TypeOrmModule } from "@nestjs/typeorm";
import { CommonModule } from "src/common/common.module";
import { AccountAdChannel } from "../channels/domain/entities/account-ad-channel.entity";
import { AccountChannel } from "../channels/domain/entities/account-channel.entity";
import { AccountsController } from "./accounts.controller";
import { AccountsService } from "./accounts.service";
import { AccountUser } from "./entities/account-user.entity";
import { Account } from "./entities/account.entity";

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
  providers: [AccountsService],
  controllers: [AccountsController],
  exports: [AccountsService],
})
export class AccountsModule {}
