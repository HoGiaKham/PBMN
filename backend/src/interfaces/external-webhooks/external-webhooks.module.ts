import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { FacebookWebhookModule } from './facebook-webhook/facebook-webhook.module';

@Module({
	imports: [
		ConfigModule.forRoot(),
		FacebookWebhookModule
	]
})
export class ExternalWebhooksModule { }
