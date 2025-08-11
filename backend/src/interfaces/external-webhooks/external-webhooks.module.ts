import { Module } from '@nestjs/common';
import { FacebookWebhookModule } from './facebook-webhook/facebook-webhook.module';

@Module({
	imports: [
		FacebookWebhookModule
	]
})
export class ExternalWebhooksModule { }
