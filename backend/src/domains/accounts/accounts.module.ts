// src/account/account.module.ts
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from './entities/account.entity';
import { CommonModule } from 'src/common/common.module';
import { AccountsService } from './accounts.service';
import { AccountsController } from './accounts.controller';
import { WebsocketModule } from 'src/interfaces/websocket/websocket.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account]),
    CommonModule,
    WebsocketModule,
  ],
  providers: [AccountsService],
  controllers: [AccountsController],
  exports: [AccountsService],
})
export class AccountsModule { }
