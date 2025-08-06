import { Injectable } from '@nestjs/common';
import { NotificationGateway } from '../websocket/gateways/notification.gateway';
 
@Injectable()
export class FacebookWebhookService {
	constructor(private readonly notificationGateway: NotificationGateway) { }

	async processIncomingMessage(payload: any): Promise<void> {
	 
		// Emit thông báo đến client WebSocket
		 
	}
}
