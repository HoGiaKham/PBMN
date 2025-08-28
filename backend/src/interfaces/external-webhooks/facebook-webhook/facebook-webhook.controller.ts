import { Controller, Get, Logger, Post, Query, Req, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';

@Controller('webhook/facebook')
export class FacebookWebhookController {
  private readonly logger = new Logger(FacebookWebhookController.name);

  constructor(private configService: ConfigService) {}

  @Get()
  verifyWebhook(
    @Query('hub.mode') mode: string,
    @Query('hub.verify_token') token: string,
    @Query('hub.challenge') challenge: string,
    @Res() res: Response,
  ) {
    const VERIFY_TOKEN = this.configService.get<string>(
      'FACEBOOK_VERIFY_TOKEN',
    );

    if (mode === 'subscribe' && token === VERIFY_TOKEN) {
      this.logger.debug('Webhook verified successfully.');
      return res.status(200).send(challenge);
    } else {
      this.logger.warn('Webhook verification failed.');
      return res.sendStatus(403);
    }
  }

  @Post()
  handleWebhook(@Req() req: Request, @Res() res: Response) {
    // const body = req.body;
    this.logger.debug('New message received:', req.body);

    // if (body.object === 'page') {
    //   body.entry.forEach((entry) => {
    //     const event = entry.messaging?.[0];
    //     this.logger.debug('New message received:', event);
    //     // Handle message logic here
    //   });
    // }
    return res.status(200).send('EVENT_RECEIVED');

    // return res.sendStatus(404);
  }
}
