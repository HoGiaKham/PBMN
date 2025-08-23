import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FacebookAdAccountsModule } from 'src/domains/facebook-ad-accounts/facebook-ad-accounts.module';
import { FacebookAdCreativesController } from './facebook-ad-creatives.controller';
import { FacebookAdCreativesService } from './facebook-ad-creatives.service';
 

@Module({
  imports: [HttpModule, FacebookAdAccountsModule],
  controllers: [FacebookAdCreativesController],
  providers: [FacebookAdCreativesService],
  exports: [FacebookAdCreativesService],
})
export class FacebookAdCreativesModule { }
