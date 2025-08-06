import { Module } from '@nestjs/common';
import { ChatGateway } from './gateways/chat.gateway';
import { NotificationGateway } from './gateways/notification.gateway';

@Module({
	providers: [ChatGateway, NotificationGateway],
	exports: [ChatGateway, NotificationGateway],
})
export class WebsocketModule { }
