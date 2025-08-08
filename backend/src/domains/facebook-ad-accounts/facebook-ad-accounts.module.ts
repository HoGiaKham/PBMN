import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FacebookAdAccountsController } from './facebook-ad-accounts.controller';
import { FacebookAdAccountsService } from './facebook-ad-accounts.service';

@Module({
	imports: [
		HttpModule,
	],
	controllers: [FacebookAdAccountsController],
	providers: [FacebookAdAccountsService],
})
export class FacebookAdAccountsModule { }
