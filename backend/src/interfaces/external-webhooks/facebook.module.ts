import { Module } from '@nestjs/common';
import { FacebookWebhookController } from './facebook.controller';
import { FacebookWebhookService } from './facebook.service';
import { NotificationGateway } from '../websocket/gateways/notification.gateway';

@Module({
	controllers: [FacebookWebhookController],
	providers: [FacebookWebhookService, NotificationGateway],
})
export class FacebookWebhookModule { }
