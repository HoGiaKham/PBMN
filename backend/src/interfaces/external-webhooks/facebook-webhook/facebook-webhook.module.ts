import { Module } from '@nestjs/common';
import { FacebookWebhookController } from './facebook-webhook.controller';
import { FacebookWebhookService } from './facebook-webhook.service';

@Module({
  controllers: [FacebookWebhookController],
  providers: [FacebookWebhookService],
})
export class FacebookWebhookModule {}
