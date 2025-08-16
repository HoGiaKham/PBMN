import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FacebookAdAccountsModule } from 'src/domains/facebook-ad-accounts/facebook-ad-accounts.module';
import { FacebookAdsController } from './facebook-ads.controller';
import { FacebookAdsService } from './facebook-ads.service';

@Module({
  imports: [
    HttpModule,
    FacebookAdAccountsModule,
  ],
  controllers: [FacebookAdsController],
  providers: [FacebookAdsService],
  exports: [FacebookAdsService],
})
export class FacebookAdsModule {}
