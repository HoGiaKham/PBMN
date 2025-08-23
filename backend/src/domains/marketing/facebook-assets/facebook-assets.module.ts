import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FacebookAssetsService } from './facebook-assets.service';
import { FacebookAdAccountsController } from 'src/domains/facebook-ad-accounts/facebook-ad-accounts.controller';
import { FacebookAdAccountsModule } from 'src/domains/facebook-ad-accounts/facebook-ad-accounts.module';

@Module({
  imports: [
    HttpModule,
    FacebookAdAccountsModule,
  ],
  controllers: [FacebookAdAccountsController],
  providers: [FacebookAssetsService],
  exports: [FacebookAssetsService],
})
export class FacebookAssetsModule { }
