import { Controller, Post, Body } from '@nestjs/common';
import { FacebookWebhookService } from './facebook.service';

@Controller('webhook/facebook')
export class FacebookWebhookController {
	constructor(private readonly fbService: FacebookWebhookService) { }

	@Post()
	handleWebhook(@Body() payload: any) {
		return this.fbService.processIncomingMessage(payload);
	}
}
