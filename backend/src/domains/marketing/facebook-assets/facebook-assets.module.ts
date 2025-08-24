import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FacebookAdAccountsModule } from 'src/domains/facebook-ad-accounts/facebook-ad-accounts.module';
import { FacebookAssetsService } from './facebook-assets.service';
import { FacebookAssetsController } from './facebook-assets.controller';

@Module({
  imports: [
    HttpModule,
    FacebookAdAccountsModule,
  ],
  controllers: [FacebookAssetsController],
  providers: [FacebookAssetsService],
  exports: [FacebookAssetsService],
})
export class FacebookAssetsModule { }
