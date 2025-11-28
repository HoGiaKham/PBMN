import { Logger, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { REDIS_PUBSUB } from 'src/shared/tokens/di.tokens';
import { baseRedisOptions } from '../redis.base-options';

export const RedisPubSubProvider: Provider = {
  provide: REDIS_PUBSUB,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const logger = new Logger('RedisPubSub');
    const client = new Redis({
      ...baseRedisOptions,
      host: config.get('REDIS_PUBSUB_HOST'),
      port: config.get<number>('REDIS_PUBSUB_PORT'),
      password: config.get('REDIS_PUBSUB_PASSWORD'),
    });

    client.on('ready', () => logger.debug('Redis PubSub connected'));
    client.on('error', (err) => logger.error(err));

    return client;
  },
};
