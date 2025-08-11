import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommonModule } from 'src/common/common.module';
import { WebsocketModule } from 'src/interfaces/websocket/websocket.module';
import { AccountsController } from './accounts.controller';
import { AccountsService } from './accounts.service';
import { AccountUser } from './entities/account-user.entity';
import { Account } from './entities/account.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { AccountAdChannel } from '../channels/entities/account-ad-channel.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Account,
      AccountUser,
      AccountAdChannel
    ]),
    CommonModule,
    NotificationsModule,
    WebsocketModule,
  ],
  providers: [AccountsService],
  controllers: [AccountsController],
  exports: [AccountsService],
})
export class AccountsModule { }
