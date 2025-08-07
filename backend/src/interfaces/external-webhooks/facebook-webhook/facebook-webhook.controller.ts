import { Controller, Get, Post, Query, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

@Controller('webhook/facebook')
export class FacebookWebhookController {
	constructor(private configService: ConfigService) { }

	@Get()
	verifyWebhook(
		@Query('hub.mode') mode: string,
		@Query('hub.verify_token') token: string,
		@Query('hub.challenge') challenge: string,
		@Res() res: Response,
	) {
		const VERIFY_TOKEN = this.configService.get<string>('FACEBOOK_VERIFY_TOKEN');

		if (mode === 'subscribe' && token === VERIFY_TOKEN) {
			console.log('✅ Webhook verified successfully.');
			return res.status(200).send(challenge);
		} else {
			console.warn('❌ Webhook verification failed.');
			return res.sendStatus(403);
		}
	}

	@Post()
	handleWebhook(@Req() req: Request, @Res() res: Response) {
		const body = req.body;

		if (body.object === 'page') {
			body.entry.forEach(entry => {
				const event = entry.messaging?.[0];
				console.log('📩 New message received:', event);
				// Handle message logic here
			});

			return res.status(200).send('EVENT_RECEIVED');
		}

		return res.sendStatus(404);
	}
}
