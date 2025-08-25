import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FacebookAdAccountsModule } from 'src/domains/facebook-ad-accounts/facebook-ad-accounts.module';
import { FacebookAdsController } from './facebook-ads.controller';
import { FacebookAdsService } from './facebook-ads.service';
import { NotificationsModule } from 'src/domains/notifications/notifications.module';
import { WebsocketModule } from 'src/interfaces/websocket/websocket.module';

@Module({
  imports: [
    HttpModule,
    FacebookAdAccountsModule,
    NotificationsModule,
    WebsocketModule,
  ],
  controllers: [FacebookAdsController],
  providers: [FacebookAdsService],
  exports: [FacebookAdsService],
})
export class FacebookAdsModule {}
