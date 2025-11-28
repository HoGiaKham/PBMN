import { Logger, Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { REDIS_CACHE } from 'src/shared/tokens/di.tokens';
import { baseRedisOptions } from '../redis.base-options';

export const RedisCacheProvider: Provider = {
  provide: REDIS_CACHE,
  inject: [ConfigService],
  useFactory: (config: ConfigService) => {
    const logger = new Logger('RedisCache');
    const client = new Redis({
      ...baseRedisOptions,
      host: config.get('REDIS_CACHE_HOST'),
      port: config.get<number>('REDIS_CACHE_PORT'),
      password: config.get('REDIS_CACHE_PASSWORD'),
    });

    client.on('ready', () => logger.debug('Redis Cache connected'));
    client.on('error', (err) => logger.error(err));

    return client;
  },
};
