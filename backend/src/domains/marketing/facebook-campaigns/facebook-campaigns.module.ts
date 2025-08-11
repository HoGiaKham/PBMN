import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FacebookAdAccountsModule } from 'src/domains/facebook-ad-accounts/facebook-ad-accounts.module';
import { FacebookCampaignsController } from './facebook-campaigns.controller';
import { FacebookCampaignsService } from './facebook-campaigns.service';

@Module({
	imports: [
		TypeOrmModule.forFeature([]),
		HttpModule,
		FacebookAdAccountsModule,
	],
	controllers: [FacebookCampaignsController],
	providers: [FacebookCampaignsService],
})
export class FacebookCampaignsModule { }
