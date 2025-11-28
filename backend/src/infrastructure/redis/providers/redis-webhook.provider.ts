import { Provider, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis'; 
import { baseRedisOptions } from '../redis.base-options';
import { REDIS_WEBHOOK } from 'src/shared/tokens/di.tokens';

export const RedisWebhookProvider: Provider = {
  provide: REDIS_WEBHOOK,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const logger = new Logger('RedisWebhook');
    const client = new Redis({
      ...baseRedisOptions,
      host: config.get('REDIS_WEBHOOK_HOST'),
      port: config.get<number>('REDIS_WEBHOOK_PORT'),
      password: config.get('REDIS_WEBHOOK_PASSWORD'),
    });

    client.on('ready', () => logger.debug('Redis Webhook connected'));
    client.on('error', (err) => logger.error(err));

    return client;
  },
};
